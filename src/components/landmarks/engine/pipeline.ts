/**
 * The normal view. While the camera moves, each frame is one quick picture.
 * Once it rests, frames are averaged with the sun and sky sampled from a
 * slightly different point each time, which gives soft shadows, shade from the
 * open sky and smooth edges; then drawing stops.
 */
import {
  Color, DepthTexture, DirectionalLight, FloatType, HalfFloatType, Matrix4, Mesh, MeshBasicMaterial, NearestFilter, NoBlending,
  OrthographicCamera, PCFShadowMap, PerspectiveCamera, PMREMGenerator, Scene, ShaderMaterial, Vector2, Vector3,
  WebGLRenderer, WebGLRenderTarget, EquirectangularReflectionMapping, ACESFilmicToneMapping, UnsignedIntType,
  type BufferGeometry, type Texture,
} from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import type { Sky } from './atmosphere';
import { SHINY, type Look, type SurfaceId } from './materials';
import { AIR, FULL_SCREEN, type Air } from './shaderParts';

export const REST_FRAMES = 72;
const STILL_AMBIENT = 0.36;
const MOVING_AMBIENT = 0.72;

const halton = (i: number, base: number): number => {
  let [f, r] = [1, 0];
  for (let n = i; n > 0; n = Math.floor(n / base)) {
    f /= base;
    r += f * (n % base);
  }
  return r;
};

const BEAMS = /* glsl */ `
varying vec2 vUv;
uniform sampler2D depthMap, sunDepth;
uniform mat4 unproject, sunMatrix;
uniform vec3 eye;
uniform float turn;
${AIR}
void main() {
  float depth = textureLod(depthMap, vUv, 0.0).r;
  vec4 far = unproject * vec4(vUv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
  vec3 ray = far.xyz / far.w - eye;
  float len = length(ray);
  vec3 rd = ray / len;
  len = min(len, hazeReach);
  const int STEPS = 22;
  float start = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))) + turn);
  float total = hazeDepth(eye, rd, len);
  float k = rd.y * haze.y;
  float here = haze.x * exp(-max(eye.y - haze.z, 0.0) * haze.y);
  vec3 sum = vec3(0.0);
  for (int i = 0; i < STEPS; i++) {
    // Equal shares of haze, so no step is wasted on thin air.
    float d = (float(i) + start) / float(STEPS) * total;
    float t = abs(k) < 1e-6 ? d / here : -log(max(1.0 - d * k / here, 1e-6)) / k;
    vec3 p = eye + rd * min(t, len);
    vec4 s = sunMatrix * vec4(p, 1.0);
    float lit = 1.0;
    if (all(lessThan(abs(s.xyz - 0.5), vec3(0.5)))) lit = step(s.z - 0.0015, textureLod(sunDepth, s.xy, 0.0).r);
    sum += hazeLight(rd, lit) * exp(-d * LOSS);
  }
  gl_FragColor = vec4(sum * total / float(STEPS), 1.0);
}
`;

const COMBINE = /* glsl */ `
varying vec2 vUv;
uniform sampler2D picture, beams, depthMap, before;
uniform mat4 unproject;
uniform vec3 eye;
uniform vec2 beamSize;
uniform float share;
uniform vec2 range;
${AIR}
float away(float d) { return range.x * range.y / (range.y - d * (range.y - range.x)); }
void main() {
  float depth = textureLod(depthMap, vUv, 0.0).r;
  vec4 far = unproject * vec4(vUv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
  vec3 ray = far.xyz / far.w - eye;
  float len = length(ray);
  vec3 rd = ray / len;
  vec4 seen = texture2D(picture, vUv);
  vec3 c = seen.rgb + (skyAt(rd) + sunDisc(rd)) * (1.0 - seen.a);
  // Blend neighbouring beam samples, but only those at about the same distance, so edges don't glow.
  vec3 glow = vec3(0.0);
  float total = 0.0, here = away(depth);
  for (int y = -1; y <= 2; y++) for (int x = -1; x <= 2; x++) {
    vec2 at = (floor(vUv * beamSize - 0.5) + vec2(x, y) + 0.5) / beamSize;
    float w = 1e-4 + exp(-abs(away(textureLod(depthMap, at, 0.0).r) - here) / (here * 0.05));
    glow += textureLod(beams, at, 0.0).rgb * w;
    total += w;
  }
  c = c * exp(-hazeDepth(eye, rd, min(len, hazeReach)) * LOSS) + glow / total;
  c = min(c, vec3(4.0));
  gl_FragColor = vec4(share < 1.0 ? mix(texture2D(before, vUv).rgb, c, share) : c, 1.0);
}
`;

const SHOW = /* glsl */ `
varying vec2 vUv;
uniform sampler2D picture;
void main() {
  gl_FragColor = vec4(texture2D(picture, vUv).rgb, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export interface Setting {
  /** The middle of the model and how far its shadows reach. */
  readonly centre: Vector3;
  readonly reach: number;
  readonly haze: number;
  readonly floor: number;
}

export class Pipeline {
  readonly renderer: WebGLRenderer;
  readonly camera = new PerspectiveCamera(32, 1, 1, 1000);
  readonly air: Air = {
    skyMap: { value: null }, sunDir: { value: new Vector3(0, 1, 0) }, sunColor: { value: new Color() }, skyGlow: { value: new Color() },
    haze: { value: new Vector3() }, hazeReach: { value: 1000 },
  };
  frames = 0;

  private readonly scene = new Scene();
  private readonly sun = new DirectionalLight('#fff', 1);
  private readonly open = new DirectionalLight('#fff', 1);
  private readonly meshes: Mesh[] = [];
  private picture: WebGLRenderTarget;
  private beams: WebGLRenderTarget;
  private kept: [WebGLRenderTarget, WebGLRenderTarget];
  private readonly sunView = new OrthographicCamera();
  private readonly sunMap: WebGLRenderTarget;
  private readonly depthOnly = new MeshBasicMaterial({ colorWrite: false });
  private environment: WebGLRenderTarget | undefined;
  private readonly beamPass: FullScreenQuad;
  private readonly combinePass: FullScreenQuad;
  private readonly showPass: FullScreenQuad;
  private readonly size = new Vector2(1, 1);
  private readonly setting: Setting;

  constructor(renderer: WebGLRenderer, parts: Map<SurfaceId, BufferGeometry>, looks: Map<SurfaceId, Look>, setting: Setting, light: boolean) {
    this.setting = setting;
    this.renderer = renderer;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.setClearColor(0x000000, 0);

    for (const [id, geometry] of parts) {
      const mesh = new Mesh(geometry, looks.get(id)!.material);
      mesh.receiveShadow = true;
      mesh.castShadow = id !== 'sea' && id !== 'fire';
      mesh.name = id;
      this.meshes.push(mesh);
      this.scene.add(mesh);
    }
    const { centre, reach } = setting;
    for (const [lamp, size] of [[this.sun, light ? 2048 : 3072], [this.open, light ? 1024 : 1536]] as const) {
      lamp.castShadow = true;
      lamp.shadow.mapSize.set(size, size);
      Object.assign(lamp.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: reach * 4 });
      lamp.shadow.normalBias = (reach / size) * 1.6;
      lamp.shadow.bias = -0.0002;
      lamp.target.position.copy(centre);
      this.scene.add(lamp, lamp.target);
    }

    const target = (depth: boolean) =>
      new WebGLRenderTarget(1, 1, {
        type: HalfFloatType, samples: depth ? (light ? 2 : 4) : 0,
        depthBuffer: depth, depthTexture: depth ? new DepthTexture(1, 1, UnsignedIntType) : null,
      });
    this.picture = target(true);
    this.beams = target(false);
    // Some phones can't draw into full-precision images.
    const type = renderer.extensions.has('EXT_color_buffer_float') ? FloatType : HalfFloatType;
    const keep = () => new WebGLRenderTarget(1, 1, { type, minFilter: NearestFilter, magFilter: NearestFilter, depthBuffer: false });
    this.kept = [keep(), keep()];
    this.sunMap = new WebGLRenderTarget(1024, 1024, { depthTexture: new DepthTexture(1024, 1024, UnsignedIntType) });

    const pass = (fragmentShader: string, uniforms: Record<string, { value: unknown }>, toneMapped = false) =>
      new FullScreenQuad(new ShaderMaterial({ vertexShader: FULL_SCREEN, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: NoBlending, toneMapped }));
    const eye = { value: this.camera.position };
    const unproject = { value: new Matrix4() };
    const depthMap = { value: this.picture.depthTexture };
    this.beamPass = pass(BEAMS, { ...this.air, eye, unproject, depthMap, sunDepth: { value: this.sunMap.depthTexture }, sunMatrix: { value: new Matrix4() }, turn: { value: 0 } });
    this.combinePass = pass(COMBINE, { ...this.air, eye, unproject, depthMap, picture: { value: this.picture.texture }, beams: { value: this.beams.texture }, before: { value: null }, beamSize: { value: new Vector2() }, share: { value: 1 }, range: { value: new Vector2(1, 1000) } });
    this.showPass = pass(SHOW, { picture: { value: null } }, true);
  }

  private uniforms(pass: FullScreenQuad): Record<string, { value: unknown }> {
    return (pass.material as ShaderMaterial).uniforms;
  }

  /** `haze` multiplies the model's own haze. */
  setSky(sky: Sky, haze = 1): void {
    const { renderer, air, setting: { centre, reach, floor } } = this;
    air.skyMap.value = sky.map;
    air.sunDir.value.copy(sky.sun);
    air.sunColor.value.copy(sky.sunColor);
    air.skyGlow.value.copy(sky.skyColor).multiplyScalar(0.8);
    air.haze.value.set(this.setting.haze * haze, 1 / (reach * 0.9), floor);
    air.hazeReach.value = reach * 60;

    this.environment?.dispose();
    const pmrem = new PMREMGenerator(renderer);
    sky.map.mapping = EquirectangularReflectionMapping;
    this.environment = pmrem.fromEquirectangular(sky.map);
    pmrem.dispose();
    for (const mesh of this.meshes) (mesh.material as Look['material']).envMap = this.environment.texture;

    // Open the lens wider as the light fades, though not all the way: evening should look like evening.
    const bright = (c: Color) => c.r * 0.3 + c.g * 0.6 + c.b * 0.1;
    const light = bright(sky.sunColor) * (0.35 + 0.65 * sky.sun.y) + bright(sky.skyColor) * Math.PI;
    renderer.toneMappingExposure = 3.4 * light ** -0.8;

    this.sun.color.copy(sky.sunColor);
    this.open.color.copy(sky.skyColor);
    this.aim(this.sun, sky.sun);

    // Depth as the sun sees it, for the beams.
    const v = this.sunView;
    Object.assign(v, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: reach * 4 });
    v.position.copy(centre).addScaledVector(sky.sun, reach * 2);
    v.lookAt(centre);
    v.updateProjectionMatrix();
    v.updateMatrixWorld();
    this.scene.overrideMaterial = this.depthOnly;
    const waters = this.meshes.filter((m) => !m.castShadow);
    waters.forEach((m) => (m.visible = false));
    renderer.shadowMap.enabled = false;
    renderer.setRenderTarget(this.sunMap);
    renderer.clear();
    renderer.render(this.scene, v);
    renderer.shadowMap.enabled = true;
    renderer.setRenderTarget(null);
    waters.forEach((m) => (m.visible = true));
    this.scene.overrideMaterial = null;
    (this.uniforms(this.beamPass).sunMatrix.value as Matrix4)
      .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(v.projectionMatrix)
      .multiply(v.matrixWorldInverse);
    this.frames = 0;
  }

  private aim(lamp: DirectionalLight, towards: Vector3): void {
    lamp.position.copy(this.setting.centre).addScaledVector(towards, this.setting.reach * 2);
  }

  resize(w: number, h: number, ratio: number): void {
    const { renderer, camera } = this;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h);
    renderer.getDrawingBufferSize(this.size);
    const { x, y } = this.size;
    this.picture.setSize(x, y);
    this.kept.forEach((k) => k.setSize(x, y));
    const [bw, bh] = [Math.ceil(x / 2), Math.ceil(y / 2)];
    this.beams.setSize(bw, bh);
    (this.uniforms(this.combinePass).beamSize.value as Vector2).set(bw, bh);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    this.frames = 0;
  }

  /** Draws one frame. Returns false once the picture has settled. */
  draw(moving: boolean): boolean {
    if (moving) this.frames = 0;
    if (this.frames >= REST_FRAMES) return false;
    const { renderer, camera, size } = this;
    const n = this.frames;
    const still = n > 0;

    if (still) {
      camera.setViewOffset(size.x, size.y, halton(n, 2) - 0.5, halton(n, 3) - 0.5, size.x, size.y);
      // Somewhere in the sun's disc, and somewhere in the sky.
      const side = new Vector3(0, 1, 0).cross(this.air.sunDir.value).normalize();
      const up = this.air.sunDir.value.clone().cross(side);
      const [a, r] = [halton(n, 2) * Math.PI * 2, Math.sqrt(halton(n, 5)) * 0.009];
      this.aim(this.sun, this.air.sunDir.value.clone().addScaledVector(side, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r).normalize());
      const [y, b] = [0.04 + 0.96 * halton(n, 3), halton(n, 7) * Math.PI * 2];
      const flat = Math.sqrt(1 - y * y);
      this.aim(this.open, new Vector3(Math.cos(b) * flat, y, Math.sin(b) * flat));
      this.open.intensity = Math.PI * 2 * 0.82;
    } else {
      camera.clearViewOffset();
      this.aim(this.sun, this.air.sunDir.value);
      this.aim(this.open, new Vector3(-0.25, 0.94, 0.22).normalize());
      this.open.intensity = Math.PI * 0.62;
    }
    for (const mesh of this.meshes) {
      const shiny = SHINY.has(mesh.name as SurfaceId);
      (mesh.material as Look['material']).envMapIntensity = shiny ? 1 : still ? STILL_AMBIENT : MOVING_AMBIENT;
    }

    renderer.setRenderTarget(this.picture);
    renderer.clear();
    renderer.render(this.scene, camera);

    const beams = this.uniforms(this.beamPass);
    const combine = this.uniforms(this.combinePass);
    (beams.unproject.value as Matrix4).multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    (combine.range.value as Vector2).set(camera.near, camera.far);
    beams.turn.value = still ? (n * 0.61803) % 1 : 0;
    renderer.setRenderTarget(this.beams);
    this.beamPass.render(renderer);

    const [before, next] = this.kept;
    // The first, moving-quality frame is replaced rather than averaged in.
    combine.share.value = n < 2 ? 1 : 1 / n;
    combine.before.value = before.texture;
    renderer.setRenderTarget(next);
    this.combinePass.render(renderer);
    this.kept = [next, before];

    // Let a few samples gather before the settled picture replaces the moving one.
    if (n === 0 || n >= Math.min(10, REST_FRAMES)) this.show(next.texture);
    camera.clearViewOffset();
    this.frames = n + 1;
    return true;
  }

  show(texture: Texture): void {
    this.uniforms(this.showPass).picture.value = texture;
    this.renderer.setRenderTarget(null);
    this.showPass.render(this.renderer);
  }

  get canvas(): HTMLCanvasElement {
    return this.renderer.domElement;
  }

  dispose(): void {
    for (const mesh of this.meshes) {
      mesh.geometry.dispose();
      const m = mesh.material as Look['material'];
      [m.map, m.normalMap, m.roughnessMap].forEach((t) => t?.dispose());
      m.dispose();
    }
    this.sun.shadow.dispose();
    this.open.shadow.dispose();
    [this.picture, this.beams, ...this.kept, this.sunMap, this.environment].forEach((t) => t?.dispose());
    for (const pass of [this.beamPass, this.combinePass, this.showPass]) {
      (pass.material as ShaderMaterial).dispose();
      pass.dispose();
    }
    this.depthOnly.dispose();
  }
}
