/**
 * The ray-traced view. Every pixel follows real light paths: from the eye to a
 * surface, on to the sun (is it in shadow?), and by bounces off other surfaces
 * or out to the sky. One pass is grainy, so passes are averaged, and the
 * first ones are cleaned up by a filter that respects edges.
 *
 * Finding what a ray hits is done by three-mesh-bvh. Loaded only on request.
 */
import {
  BufferAttribute, BufferGeometry, CanvasTexture, DataArrayTexture, DataTexture, FloatType, HalfFloatType, LinearFilter,
  LinearMipmapLinearFilter, Matrix4, NearestFilter, NoBlending, NoColorSpace, RepeatWrapping, RGBAFormat, ShaderMaterial, SRGBColorSpace, Vector2, Vector4,
  WebGLRenderTarget, Color, GLSL3, type PerspectiveCamera, type Texture, type WebGLRenderer,
} from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { BVHShaderGLSL, MeshBVH, MeshBVHUniformStruct, type SerializedBVH } from 'three-mesh-bvh';
import type { Packed } from './pack';
import type { Look, SurfaceId } from './materials';
import { AIR, type Air } from './shaderParts';

const FULL_SAMPLES = 256;
const MAX_SURFACES = 24;

const VERTEX = /* glsl */ `
out vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const TRACE = /* glsl */ `
precision highp float;
precision highp int;
precision highp sampler2DArray;
precision highp isampler2D;
precision highp usampler2D;
#define BVH_STACK_DEPTH 60
#define INFINITY 1e20
#define PI 3.14159265
${BVHShaderGLSL.common_functions}
${BVHShaderGLSL.bvh_struct_definitions}
${BVHShaderGLSL.bvh_ray_functions}
#define texture2D texture
${AIR}
in vec2 vUv;
layout(location = 0) out vec4 outColor;
layout(location = 1) out vec4 outAir;
layout(location = 2) out vec4 outAlbedo;
layout(location = 3) out vec4 outNormal;
uniform BVH bvh;
uniform sampler2D normalTex, surfaceTex;
uniform sampler2DArray colors, reliefs;
uniform sampler2D bigColor, bigRelief;
uniform vec4 tints[${MAX_SURFACES}];   // colour, roughness
uniform vec4 details[${MAX_SURFACES}]; // layer (-1 none, -2 the big one), texels per metre, relief, glow
uniform mat4 unproject;
uniform vec3 eye;
uniform vec2 size;
uniform float pixelAngle, sharp;
uniform int pass;

uint state;
float rnd() {
  state = state * 747796405u + 2891336453u;
  uint w = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
  return float((w >> 22u) ^ w) * 2.3283064365386963e-10;
}

// Is anything in the way? Stops at the first thing found.
bool blocked(vec3 ro, vec3 rd) {
  int top = 0;
  uint stack[BVH_STACK_DEPTH];
  stack[0] = 0u;
  vec3 bc, n; float d, side;
  while (top > -1 && top < BVH_STACK_DEPTH) {
    uint node = stack[top--];
    if (!intersectsBVHNodeBounds(ro, rd, bvh.bvhBounds, node, d)) continue;
    uvec2 info = uTexelFetch1D(bvh.bvhContents, node).xy;
    if (bool(info.x & 0xffff0000u)) {
      uint end = info.y + (info.x & 0xffffu);
      for (uint i = info.y; i < end; i++) {
        uvec3 v = uTexelFetch1D(bvh.index, i).xyz;
        if (intersectsTriangle(ro, rd, texelFetch1D(bvh.position, v.x).rgb, texelFetch1D(bvh.position, v.y).rgb, texelFetch1D(bvh.position, v.z).rgb, bc, n, d, side) && d > 0.0) return true;
      }
    } else {
      stack[++top] = node + info.y;
      stack[++top] = node + 1u;
    }
  }
  return false;
}

struct Surface { vec3 albedo; vec3 n; vec3 flatN; float rough; float glow; };

Surface surfaceAt(uvec4 f, vec3 bc, vec3 rd, float cone, vec3 faceN) {
  vec4 n0 = texelFetch1D(normalTex, f.x), n1 = texelFetch1D(normalTex, f.y), n2 = texelFetch1D(normalTex, f.z);
  vec4 s0 = texelFetch1D(surfaceTex, f.x), s1 = texelFetch1D(surfaceTex, f.y), s2 = texelFetch1D(surfaceTex, f.z);
  int id = int(n0.w + 0.5);
  vec2 uv = s0.xy * bc.x + s1.xy * bc.y + s2.xy * bc.z;
  vec3 pack = vec3(s0.z, s1.z, s2.z);
  vec3 worn = mod(floor(vec3(dot(floor(pack / 65536.0), bc), dot(mod(floor(pack / 256.0), 256.0), bc), dot(mod(pack, 256.0), bc)) + 0.5), 256.0) / 100.0;
  Surface s;
  s.flatN = faceN;
  s.n = normalize(n0.xyz * bc.x + n1.xyz * bc.y + n2.xyz * bc.z);
  if (dot(s.n, faceN) < 0.0) s.n = -s.n;
  vec4 tint = tints[id], detail = details[id];
  s.albedo = tint.rgb * worn;
  s.rough = tint.a;
  s.glow = detail.w;
  if (detail.x > -1.5 && detail.x < -0.5) return s;
  float lod = max(0.0, log2(cone * detail.y / max(0.12, abs(dot(rd, faceN)))));
  vec4 c; vec3 r;
  if (detail.x < -1.5) {
    c = textureLod(bigColor, uv, lod); c.a = 0.85;
    r = textureLod(bigRelief, uv, lod).xyz;
  } else {
    c = textureLod(colors, vec3(uv, detail.x), lod);
    r = textureLod(reliefs, vec3(uv, detail.x), lod).xyz;
  }
  s.albedo *= c.rgb;
  s.rough = clamp(s.rough * c.a, 0.05, 1.0);
  // Relief: lean the surface the way the normal map says.
  vec3 p0 = texelFetch1D(bvh.position, f.x).xyz, e1 = texelFetch1D(bvh.position, f.y).xyz - p0, e2 = texelFetch1D(bvh.position, f.z).xyz - p0;
  vec2 d1 = s1.xy - s0.xy, d2 = s2.xy - s0.xy;
  float det = d1.x * d2.y - d1.y * d2.x;
  if (abs(det) > 1e-12) {
    vec3 t = (e1 * d2.y - e2 * d1.y) / det, b = (e2 * d1.x - e1 * d2.x) / det;
    t = normalize(t - s.n * dot(t, s.n));
    b = normalize(b - s.n * dot(b, s.n));
    r = r * 2.0 - 1.0;
    vec3 lean = normalize(t * r.x * detail.z + b * r.y * detail.z + s.n * max(r.z, 0.05));
    if (dot(lean, -rd) > 0.02) s.n = lean;
  }
  return s;
}

mat3 basis(vec3 n) {
  float s = n.z >= 0.0 ? 1.0 : -1.0, a = -1.0 / (s + n.z), b = n.x * n.y * a;
  return mat3(vec3(1.0 + s * n.x * n.x * a, s * b, -s * n.x), vec3(b, s + n.y * n.y * a, -n.y), n);
}
float shadowing(float c, float a2) { return 2.0 * c / (c + sqrt(a2 + (1.0 - a2) * c * c)); }
float mirrorShare(float c) { return 0.04 + 0.96 * pow(1.0 - c, 5.0); }

void main() {
  vec2 px = gl_FragCoord.xy;
  state = uint(px.x) * 1973u + uint(px.y) * 9277u + uint(pass) * 26699u + 1u;
  rnd(); rnd();
  vec2 at = (px + vec2(rnd(), rnd()) - 0.5) / size;
  vec4 far = unproject * vec4(at * 2.0 - 1.0, 1.0, 1.0);
  vec3 rd = normalize(far.xyz / far.w - eye), ro = eye;
  vec3 light = vec3(0.0), through = vec3(1.0);
  vec3 airLight = vec3(0.0), airLoss = vec3(1.0), firstAlbedo = vec3(1.0), firstN = vec3(0.0);
  float firstDist = 6e4, travelled = 0.0, blur = 1.0;
  bool sharpPath = true;

  for (int bounce = 0; bounce < 5; bounce++) {
    uvec4 f = uvec4(0u); vec3 faceN = vec3(0.0), bc = vec3(0.0); float side = 1.0, dist = 0.0;
    bool hit = bvhIntersectFirstHit(bvh, ro, rd, f, faceN, bc, side, dist);

    if (bounce == 0) {
      // Light scattered by the haze along the way: pick one point and ask whether the sun reaches it.
      float len = min(hit ? dist : hazeReach, hazeReach);
      float total = hazeDepth(ro, rd, len), d = rnd() * total, k = rd.y * haze.y;
      float here = haze.x * exp(-max(ro.y - haze.z, 0.0) * haze.y);
      float t = abs(k) < 1e-6 ? d / here : -log(max(1.0 - d * k / here, 1e-6)) / k;
      float lit = blocked(ro + rd * min(t, len), sunDir) ? 0.0 : 1.0;
      airLight = hazeLight(rd, lit) * exp(-d * LOSS) * total;
      airLoss = exp(-total * LOSS);
      firstDist = hit ? min(dist, 6e4) : 6e4;
    }
    if (!hit) {
      light += through * (skyAt(rd) + (bounce == 0 ? sunDisc(rd) : vec3(0.0)));
      break;
    }
    travelled += dist;
    Surface s = surfaceAt(f, bc, rd, travelled * pixelAngle * blur, faceN);
    if (bounce == 0) { firstAlbedo = max(s.albedo, vec3(0.03)); firstN = s.n; }
    if (s.glow > 0.0) { light += through * s.albedo * s.glow; break; }

    vec3 p = ro + rd * dist + s.flatN * (0.002 + dist * 2e-5);
    float nv = max(dot(s.n, -rd), 0.02), a = s.rough * s.rough, a2 = a * a;

    // Straight from the sun, from a random point on its disc.
    float ang = rnd() * 6.2831853, rad = sqrt(rnd()) * 0.0075;
    vec3 l = normalize(sunDir + basis(sunDir) * vec3(cos(ang) * rad, sin(ang) * rad, 0.0));
    float nl = dot(s.n, l);
    if (nl > 0.0 && dot(s.flatN, l) > 0.0 && !blocked(p, l)) {
      vec3 h = normalize(l - rd);
      float nh = max(dot(s.n, h), 0.0), q = nh * nh * (a2 - 1.0) + 1.0;
      float F = mirrorShare(max(dot(h, l), 0.0));
      float spec = a2 / (PI * q * q) * F * shadowing(nv, a2) * shadowing(nl, a2) / (4.0 * nv * nl);
      vec3 add = through * sunColor * nl * (s.albedo * (1.0 - F) / PI + (sharpPath ? spec : min(spec, 1.0)));
      light += bounce == 0 ? add : min(add, vec3(1.2));
    }

    // Then on to the next surface: mirrored, or scattered.
    float F = mirrorShare(nv), pick = clamp(F * (s.rough < 0.5 ? 1.0 : 0.6), 0.04, 0.95);
    if (rnd() < pick) {
      vec3 v = -rd * basis(s.n);
      vec3 vh = normalize(vec3(a * v.xy, v.z));
      float phi = rnd() * 6.2831853, r = sqrt(rnd());
      vec3 t1 = vh.z < 0.9999 ? normalize(cross(vec3(0.0, 0.0, 1.0), vh)) : vec3(1.0, 0.0, 0.0), t2 = cross(vh, t1);
      float x = r * cos(phi), y = r * sin(phi), m = 0.5 * (1.0 + vh.z);
      y = (1.0 - m) * sqrt(1.0 - x * x) + m * y;
      vec3 nh = x * t1 + y * t2 + sqrt(max(0.0, 1.0 - x * x - y * y)) * vh;
      vec3 h = basis(s.n) * normalize(vec3(a * nh.xy, max(1e-6, nh.z)));
      vec3 o = reflect(rd, h);
      if (dot(o, s.flatN) <= 0.0) o = reflect(o, s.flatN);
      through *= mirrorShare(max(dot(o, h), 0.0)) * shadowing(max(dot(s.n, o), 0.01), a2) / pick;
      rd = o;
      if (s.rough > 0.3) { sharpPath = false; blur = max(blur, 8.0); }
    } else {
      float phi = rnd() * 6.2831853, r2 = rnd(), r = sqrt(r2);
      vec3 o = basis(s.n) * vec3(cos(phi) * r, sin(phi) * r, sqrt(1.0 - r2));
      if (dot(o, s.flatN) <= 0.0) o = reflect(o, s.flatN);
      through *= s.albedo * (1.0 - F) / (1.0 - pick);
      rd = normalize(o);
      sharpPath = false;
      blur = max(blur, 16.0);
    }
    ro = p;
    if (bounce > 1) {
      float keep = clamp(max(through.r, max(through.g, through.b)), 0.05, 0.95);
      if (rnd() > keep) break;
      through /= keep;
    }
  }
  light = min(light, vec3(30.0));
  // Also catches the rare result that isn't a number.
  if (!(light.r >= 0.0 && light.g >= 0.0 && light.b >= 0.0)) light = vec3(0.0);
  outColor = vec4(light * airLoss + airLight, 1.0);
  outAir = vec4(airLight, firstDist);
  outAlbedo = vec4(firstAlbedo * airLoss, 1.0);
  outNormal = vec4(firstN, 1.0);
}
`;

const GATHER = /* glsl */ `
precision highp float;
in vec2 vUv;
layout(location = 0) out vec4 a;
layout(location = 1) out vec4 b;
layout(location = 2) out vec4 c;
layout(location = 3) out vec4 d;
uniform sampler2D now[4], before[4];
uniform float share;
void main() {
  a = mix(texture(before[0], vUv), texture(now[0], vUv), share);
  b = mix(texture(before[1], vUv), texture(now[1], vUv), share);
  c = mix(texture(before[2], vUv), texture(now[2], vUv), share);
  d = mix(texture(before[3], vUv), texture(now[3], vUv), share);
}
`;

/** Averages neighbours that belong to the same surface, wider each time (an "à-trous" filter). */
const CLEAN = /* glsl */ `
precision highp float;
in vec2 vUv;
layout(location = 0) out vec4 light;
layout(location = 1) out vec4 air;
uniform sampler2D gathered[4], lightIn, airIn;
uniform float stride, loose;
uniform int first;
vec3 lightAt(ivec2 p) {
  if (first == 0) return texelFetch(lightIn, p, 0).rgb;
  return max((texelFetch(gathered[0], p, 0).rgb - texelFetch(gathered[1], p, 0).rgb) / max(texelFetch(gathered[2], p, 0).rgb, vec3(1e-3)), vec3(0.0));
}
vec3 airAt(ivec2 p) { return first == 1 ? texelFetch(gathered[1], p, 0).rgb : texelFetch(airIn, p, 0).rgb; }
float tone(vec3 c) { float l = dot(c, vec3(0.3, 0.6, 0.1)); return l / (l + 0.25); }
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy), end = textureSize(gathered[0], 0) - 1;
  vec3 c0 = lightAt(p), n0 = texelFetch(gathered[3], p, 0).xyz;
  float d0 = texelFetch(gathered[1], p, 0).a, t0 = tone(c0);
  float kernel[3] = float[3](0.375, 0.25, 0.0625);
  vec3 sum = vec3(0.0), sumAir = vec3(0.0);
  float total = 0.0, totalAir = 0.0;
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
    ivec2 q = clamp(p + ivec2(x, y) * int(stride), ivec2(0), end);
    vec3 c = lightAt(q), n = texelFetch(gathered[3], q, 0).xyz;
    float d = texelFetch(gathered[1], q, 0).a, k = kernel[abs(x)] * kernel[abs(y)];
    float near = exp(-abs(d - d0) / (d0 * 0.004 * stride + 0.02));
    float w = k * near * exp(-dot(n - n0, n - n0) * 40.0) * exp(-abs(tone(c) - t0) / loose);
    sum += c * w; total += w;
    float wa = k * exp(-abs(d - d0) / (d0 * 0.2 + 1.0));
    sumAir += airAt(q) * wa; totalAir += wa;
  }
  light = vec4(sum / total, 1.0);
  air = vec4(sumAir / totalAir, 1.0);
}
`;

const FINAL = /* glsl */ `
precision highp float;
in vec2 vUv;
layout(location = 0) out vec4 color;
uniform sampler2D gathered[4], lightIn, airIn;
uniform float trust;
void main() {
  vec3 clean = texture(lightIn, vUv).rgb * texture(gathered[2], vUv).rgb + texture(airIn, vUv).rgb;
  color = vec4(mix(clean, texture(gathered[0], vUv).rgb, trust), 1.0);
}
`;

const pixels = (image: CanvasImageSource, size: number): Uint8ClampedArray => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d', { willReadFrequently: true })!;
  // Textures are stored bottom row first.
  c.translate(0, size);
  c.scale(1, -1);
  c.drawImage(image, 0, 0, size, size);
  return c.getImageData(0, 0, size, size).data;
};

/** Drops the page's own copy once the graphics chip has it. A model is far too big to keep twice. */
const sendOnce = <T extends Texture>(t: T): T => {
  t.onUpdate = () => {
    (t.image as { data: unknown }).data = null;
    t.onUpdate = null;
  };
  return t;
};

const dataTexture = (data: Float32Array): DataTexture => {
  const side = Math.ceil(Math.sqrt(data.length / 4));
  const all = new Float32Array(side * side * 4);
  all.set(data);
  const t = new DataTexture(all, side, side, RGBAFormat, FloatType);
  t.needsUpdate = true;
  return sendOnce(t);
};

export class RayTracer {
  samples = 0;
  private readonly renderer: WebGLRenderer;
  private readonly camera: PerspectiveCamera;
  private readonly bvhUniform = new MeshBVHUniformStruct();
  private readonly owned: Texture[] = [];
  private readonly trace: ShaderMaterial;
  private readonly gather: ShaderMaterial;
  private readonly clean: ShaderMaterial;
  private readonly final: ShaderMaterial;
  private readonly quad = new FullScreenQuad();
  private readonly now: WebGLRenderTarget;
  private kept: [WebGLRenderTarget, WebGLRenderTarget];
  private cleaned: [WebGLRenderTarget, WebGLRenderTarget];
  private readonly result: WebGLRenderTarget;
  private readonly size = new Vector2(1, 1);
  /** Rows of the current pass already traced, and how many to try at once. */
  private row = 0;
  private rows = 24;
  private fence: WebGLSync | null = null;
  private began = 0;
  private broken = false;

  constructor(renderer: WebGLRenderer, camera: PerspectiveCamera, packed: Packed, looks: Map<SurfaceId, Look>, air: Air, textureSize: number) {
    if (!renderer.extensions.has('EXT_color_buffer_float')) throw new Error('This graphics chip cannot draw full-precision images');
    this.renderer = renderer;
    this.camera = camera;
    renderer.debug.onShaderError = (gl, program) => {
      console.warn(gl.getProgramInfoLog(program));
      this.broken = true;
    };
    const { ids, position, normal, surface, roots, index } = packed;
    const whole = new BufferGeometry();
    whole.setAttribute('position', new BufferAttribute(position, 3));
    this.bvhUniform.updateFrom(MeshBVH.deserialize({ version: 1, roots, index, indirectBuffer: null } as SerializedBVH, whole, { setIndex: true }));
    const { index: order, position: points, bvhBounds, bvhContents } = this.bvhUniform as unknown as Record<string, Texture>;
    [order, points, bvhBounds, bvhContents].forEach(sendOnce);

    // One layer per set of images; the Library's wall is too detailed for that and stays on its own.
    const sets = [...new Set(ids.map((id) => looks.get(id)!.surface.maps).filter((m) => m && m !== 'library'))];
    const layers = Math.max(1, sets.length);
    const bytes = textureSize * textureSize * 4;
    const [colorData, reliefData] = [new Uint8Array(bytes * layers).fill(255), new Uint8Array(bytes * layers).fill(128)];
    sets.forEach((set, layer) => {
      const m = looks.get(ids.find((id) => looks.get(id)!.surface.maps === set)!)!.material;
      if (m.map) colorData.set(pixels(m.map.image as CanvasImageSource, textureSize), bytes * layer);
      if (m.normalMap) reliefData.set(pixels(m.normalMap.image as CanvasImageSource, textureSize), bytes * layer);
      else for (let i = 2; i < bytes; i += 4) reliefData[bytes * layer + i] = 255;
      const rough = m.roughnessMap && pixels(m.roughnessMap.image as CanvasImageSource, textureSize);
      for (let i = 0; i < bytes; i += 4) colorData[bytes * layer + i + 3] = rough ? rough[i + 1] : 255;
    });
    const array = (data: Uint8Array, space: string) => {
      const t = new DataArrayTexture(data, textureSize, textureSize, layers);
      Object.assign(t, { colorSpace: space, wrapS: RepeatWrapping, wrapT: RepeatWrapping, magFilter: LinearFilter, minFilter: LinearMipmapLinearFilter, generateMipmaps: true, needsUpdate: true });
      this.owned.push(t);
      return sendOnce(t);
    };
    const tints: Vector4[] = [];
    const details: Vector4[] = [];
    let big: Look | undefined;
    for (const id of ids) {
      const look = looks.get(id)!;
      const tint = new Color(look.surface.tint);
      tints.push(new Vector4(tint.r, tint.g, tint.b, look.surface.rough));
      const layer = look.surface.maps === 'library' ? -2 : look.surface.maps ? sets.indexOf(look.surface.maps) : -1;
      if (layer === -2) big = look;
      details.push(new Vector4(layer, (layer === -2 ? 4096 : textureSize) / look.surface.tile[0], look.surface.relief, look.surface.glow ?? 0));
    }
    while (tints.length < MAX_SURFACES) {
      tints.push(new Vector4(1, 1, 1, 1));
      details.push(new Vector4(-1, 1, 0, 0));
    }
    const blank = document.createElement('canvas');
    blank.width = blank.height = 1;
    const none = new CanvasTexture(blank);
    const [normalTex, surfaceTex] = [dataTexture(normal), dataTexture(surface)];
    this.owned.push(none, normalTex, surfaceTex);

    const make = (fragmentShader: string, uniforms: Record<string, { value: unknown }>) =>
      new ShaderMaterial({ glslVersion: GLSL3, vertexShader: VERTEX, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: NoBlending, toneMapped: false });
    this.trace = make(TRACE, {
      ...air, bvh: { value: this.bvhUniform }, normalTex: { value: normalTex }, surfaceTex: { value: surfaceTex },
      colors: { value: array(colorData, SRGBColorSpace) }, reliefs: { value: array(reliefData, NoColorSpace) },
      bigColor: { value: big?.material.map ?? none }, bigRelief: { value: big?.material.normalMap ?? none },
      tints: { value: tints }, details: { value: details }, unproject: { value: new Matrix4() }, eye: { value: camera.position },
      size: { value: this.size }, pixelAngle: { value: 0 }, sharp: { value: 1 }, pass: { value: 0 },
    });
    this.gather = make(GATHER, { now: { value: [] }, before: { value: [] }, share: { value: 1 } });
    this.clean = make(CLEAN, { gathered: { value: [] }, lightIn: { value: null }, airIn: { value: null }, stride: { value: 1 }, loose: { value: 1 }, first: { value: 1 } });
    this.final = make(FINAL, { gathered: { value: [] }, lightIn: { value: null }, airIn: { value: null }, trust: { value: 0 } });

    const target = (n: number, type: typeof FloatType | typeof HalfFloatType) =>
      new WebGLRenderTarget(1, 1, { count: n, type, minFilter: NearestFilter, magFilter: NearestFilter, depthBuffer: false });
    this.now = target(4, HalfFloatType);
    // Only the light itself needs full precision while it is averaged.
    const keep = () => {
      const t = target(4, HalfFloatType);
      t.textures[0].type = FloatType;
      return t;
    };
    this.kept = [keep(), keep()];
    this.cleaned = [target(2, HalfFloatType), target(2, HalfFloatType)];
    this.result = target(1, HalfFloatType);
    this.result.texture.minFilter = this.result.texture.magFilter = LinearFilter;
  }

  get progress(): number {
    return Math.min(1, this.samples / FULL_SAMPLES);
  }

  /** Starts again, for a new camera position, size or sun. */
  restart(width: number, height: number): void {
    const w = Math.max(1, Math.round(width));
    const h = Math.max(1, Math.round(height));
    if (this.size.x !== w || this.size.y !== h) {
      this.size.set(w, h);
      [this.now, ...this.kept, ...this.cleaned, this.result].forEach((t) => t.setSize(w, h));
    }
    this.samples = this.row = 0;
    const { camera } = this;
    camera.updateMatrixWorld();
    (this.trace.uniforms.unproject.value as Matrix4).multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    this.trace.uniforms.pixelAngle.value = (2 * Math.tan((camera.fov * Math.PI) / 360)) / h;
  }

  private run(material: ShaderMaterial, target: WebGLRenderTarget): void {
    this.quad.material = material;
    this.renderer.setRenderTarget(target);
    this.quad.render(this.renderer);
  }

  /** Does a slice of work if the graphics chip is free. Returns a new picture whenever a pass completes. */
  step(): Texture | undefined {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (this.fence) {
      const state = gl.clientWaitSync(this.fence, 0, 0);
      if (state === gl.TIMEOUT_EXPIRED) return undefined;
      gl.deleteSync(this.fence);
      this.fence = null;
      // Aim for slices of about 40 ms, so the page stays responsive.
      const took = Math.max(4, performance.now() - this.began);
      this.rows = Math.round(Math.min(this.size.y, Math.max(6, this.rows * Math.min(2, Math.max(0.4, 40 / took)))));
    }
    if (this.broken) throw new Error('The ray-tracing program does not run on this graphics chip');
    if (this.samples >= FULL_SAMPLES) return undefined;

    const height = Math.min(this.rows, this.size.y - this.row);
    this.now.scissorTest = true;
    this.now.scissor.set(0, this.row, this.size.x, height);
    this.trace.uniforms.pass.value = this.samples;
    this.began = performance.now();
    this.run(this.trace, this.now);
    this.row += height;

    let picture: Texture | undefined;
    if (this.row >= this.size.y) {
      this.row = 0;
      this.samples++;
      const [before, next] = this.kept;
      Object.assign(this.gather.uniforms, { now: { value: this.now.textures }, before: { value: before.textures }, share: { value: 1 / this.samples } });
      this.run(this.gather, next);
      this.kept = [next, before];
      const n = this.samples;
      // Late on, passes change little: refresh the picture less often.
      if (n <= 16 || n % 4 === 0) picture = this.develop(next);
    }
    this.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    this.renderer.setRenderTarget(null);
    return picture;
  }

  private develop(gathered: WebGLRenderTarget): Texture {
    const u = this.clean.uniforms;
    const trust = Math.min(1, Math.max(0, (this.samples - 40) / 160));
    u.gathered.value = gathered.textures;
    u.loose.value = 0.9 / Math.sqrt(this.samples) + 0.02;
    const passes = this.samples < 100 ? 4 : 3;
    for (let i = 0; i < passes; i++) {
      const [from, to] = this.cleaned;
      u.first.value = i === 0 ? 1 : 0;
      u.lightIn.value = from.textures[0];
      u.airIn.value = from.textures[1];
      u.stride.value = 2 ** i;
      this.run(this.clean, to);
      this.cleaned = [to, from];
    }
    Object.assign(this.final.uniforms, {
      gathered: { value: gathered.textures }, lightIn: { value: this.cleaned[0].textures[0] }, airIn: { value: this.cleaned[0].textures[1] }, trust: { value: trust },
    });
    this.run(this.final, this.result);
    return this.result.texture;
  }

  dispose(): void {
    if (this.fence) (this.renderer.getContext() as WebGL2RenderingContext).deleteSync(this.fence);
    this.renderer.debug.onShaderError = null;
    this.bvhUniform.dispose();
    this.owned.forEach((t) => t.dispose());
    [this.trace, this.gather, this.clean, this.final].forEach((m) => m.dispose());
    [this.now, ...this.kept, ...this.cleaned, this.result].forEach((t) => t.dispose());
    this.quad.dispose();
  }
}
