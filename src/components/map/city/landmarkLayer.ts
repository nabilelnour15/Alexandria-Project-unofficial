/**
 * Draws the landmark models on the street map, in their real places. From far away they are
 * drawn larger than life, the way a printed tourist map does it, and shrink to true size as
 * the visitor comes closer.
 */
import { MercatorCoordinate, type CustomLayerInterface, type CustomRenderMethodInput, type Map as MapLibre, type PointLike } from 'maplibre-gl';
import { SHADOW_SIZE } from './shadowSize';
import type { Miniature, MiniatureJob } from './miniature.worker';
import type { Placement } from './placements';

/** The sun, matching the light on the plain blocks: compass bearing and height, in degrees. */
export const SUN = { bearing: 215, above: 42 } as const;
/** Models never look smaller than this many pixels until the map is far out. */
const SMALLEST = 66;
export const FIRST_ZOOM = 10.6;
const RISE_MS = 700;

const rad = Math.PI / 180;
const metresPerPixel = (map: MapLibre, lat: number) => (40_075_016.7 * Math.cos(lat * rad)) / (512 * 2 ** map.getZoom());

/** How many times larger than life a model is drawn at the current zoom. */
export const enlarged = (map: MapLibre, p: Placement): number => Math.max(1, (SMALLEST * metresPerPixel(map, p.at[1])) / p.size);

/** How far above its place on the ground the top of a model shows, in pixels. */
export const topOnScreen = (map: MapLibre, p: Placement): number =>
  ((p.height * enlarged(map, p)) / metresPerPixel(map, p.at[1])) * Math.sin(map.getPitch() * rad);

const VERTEX = `#version 300 es
uniform mat4 u_matrix;
uniform float u_rise;
in vec3 a_position;
in vec3 a_color;
out vec3 v_position;
out vec3 v_color;
void main() {
  v_position = a_position;
  v_color = a_color;
  gl_Position = u_matrix * vec4(a_position.x, a_position.y * u_rise, a_position.z, 1.0);
}`;
const FRAGMENT = `#version 300 es
precision highp float;
uniform vec3 u_sun;
uniform float u_floor;
uniform float u_height;
in vec3 v_position;
in vec3 v_color;
out vec4 color;
void main() {
  if (v_position.y < u_floor - 0.05) discard;
  // Each face turns towards whoever is looking, so both sides of thin parts are lit.
  vec3 n = normalize(cross(dFdx(v_position), dFdy(v_position)));
  float sun = max(dot(n, u_sun), 0.0);
  float sky = 0.5 + 0.5 * n.y;
  vec3 light = vec3(1.0, 0.93, 0.8) * sun * 0.72 + mix(vec3(0.36, 0.33, 0.31), vec3(0.5, 0.56, 0.63), sky);
  light *= mix(0.8, 1.0, smoothstep(0.0, u_height * 0.25, v_position.y));
  color = vec4(min(v_color * light * 1.08, 1.0), 1.0);
}`;
const SHADOW_VERTEX = `#version 300 es
uniform mat4 u_matrix;
uniform vec4 u_box;
in vec2 a_corner;
out vec2 v_uv;
void main() {
  v_uv = a_corner;
  gl_Position = u_matrix * vec4(u_box.x + a_corner.x * u_box.z, 0.0, u_box.y + a_corner.y * u_box.w, 1.0);
}`;
const SHADOW_FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D u_shadow;
uniform float u_rise;
in vec2 v_uv;
out vec4 color;
void main() {
  float a = texture(u_shadow, v_uv).r * 0.34 * u_rise;
  color = vec4(vec3(0.055, 0.1, 0.14) * a, a);
}`;

interface Ready {
  readonly vao: WebGLVertexArrayObject;
  readonly count: number;
  readonly shadow: WebGLTexture;
  readonly shadowBox: Miniature['shadowBox'];
  readonly buffers: readonly WebGLBuffer[];
  readonly since: number;
}

const compile = (gl: WebGL2RenderingContext, vertex: string, fragment: string): WebGLProgram => {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
    throw new Error(`Landmark shader: ${gl.getProgramInfoLog(program)}`);
  }
  return program;
};

/** One model at a time, so several never compete for memory. Resolves to undefined when it can't be built. */
class Builders {
  private worker?: Worker;
  private last: Promise<unknown> = Promise.resolve();
  private readonly made = new Map<string, Promise<Miniature | undefined>>();
  private closed = false;

  build(p: Placement): Promise<Miniature | undefined> {
    const had = this.made.get(p.id);
    if (had) return had;
    const next = this.last.then(() => this.run(p)).catch((error: unknown) => {
      console.error(`The ${p.id} model didn't build`, error);
      // A worker that failed never answers again, so the next model starts a fresh one.
      this.worker?.terminate();
      this.worker = undefined;
      this.made.delete(p.id);
      return undefined;
    });
    this.last = next;
    this.made.set(p.id, next);
    return next;
  }

  private run(p: Placement): Promise<Miniature | undefined> {
    if (this.closed) return Promise.resolve(undefined);
    this.worker ??= new Worker(new URL('./miniature.worker.ts', import.meta.url), { type: 'module' });
    const worker = this.worker;
    // Shadows fall away from the sun; turned into the model's own right (x) and front (z).
    const away = (90 - SUN.bearing + 180 - p.turn) * rad;
    const length = 1 / Math.tan(SUN.above * rad);
    const job: MiniatureJob = { model: p.id, step: p.step, shade: [Math.cos(away) * length, -Math.sin(away) * length] };
    return new Promise((resolve, reject) => {
      worker.onmessage = (e: MessageEvent<Miniature>) => resolve(e.data);
      worker.onerror = (e) => reject(new Error(e.message || 'worker stopped'));
      worker.postMessage(job);
    });
  }

  close(): void {
    this.closed = true;
    this.worker?.terminate();
  }
}

export class LandmarkLayer implements CustomLayerInterface {
  readonly id = 'landmarks';
  readonly type = 'custom';
  readonly renderingMode = '3d';
  private map?: MapLibre;
  private gl?: WebGL2RenderingContext;
  private solid?: WebGLProgram;
  private flat?: WebGLProgram;
  private corners?: WebGLBuffer;
  private quad?: WebGLVertexArrayObject;
  private readonly ready = new Map<string, Ready>();
  private readonly builders = new Builders();
  private shown: readonly Placement[];
  private readonly calm: boolean;
  private readonly onReady: (id: string) => void;

  constructor(shown: readonly Placement[], calm: boolean, onReady: (id: string) => void) {
    this.shown = shown;
    this.calm = calm;
    this.onReady = onReady;
  }

  onAdd(map: MapLibre, gl: WebGL2RenderingContext): void {
    this.map = map;
    this.gl = gl;
    this.solid = compile(gl, VERTEX, FRAGMENT);
    this.flat = compile(gl, SHADOW_VERTEX, SHADOW_FRAGMENT);
    this.quad = gl.createVertexArray();
    this.corners = gl.createBuffer();
    gl.bindVertexArray(this.quad);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.corners);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(this.flat, 'a_corner');
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    this.show(this.shown);
  }

  /** Swaps which models stand on the map. Ones already built appear at once. */
  show(placements: readonly Placement[]): void {
    this.shown = placements;
    for (const p of placements) {
      if (this.ready.has(p.id)) continue;
      void this.builders.build(p).then((m) => {
        if (!m || !this.gl || this.ready.has(p.id)) return;
        this.ready.set(p.id, this.upload(this.gl, m));
        this.onReady(p.id);
        this.map?.triggerRepaint();
      });
    }
    this.map?.triggerRepaint();
  }

  private upload(gl: WebGL2RenderingContext, m: Miniature): Ready {
    const vao = gl.createVertexArray();
    const buffers = [gl.createBuffer(), gl.createBuffer(), gl.createBuffer()];
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers[0]);
    gl.bufferData(gl.ARRAY_BUFFER, m.position, gl.STATIC_DRAW);
    const position = gl.getAttribLocation(this.solid!, 'a_position');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers[1]);
    gl.bufferData(gl.ARRAY_BUFFER, m.color, gl.STATIC_DRAW);
    const color = gl.getAttribLocation(this.solid!, 'a_color');
    gl.enableVertexAttribArray(color);
    gl.vertexAttribPointer(color, 3, gl.UNSIGNED_BYTE, true, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers[2]);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.index, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);

    const shadow = gl.createTexture();
    const [unit, packing, flipped, premultiplied] = [gl.getParameter(gl.ACTIVE_TEXTURE), gl.getParameter(gl.UNPACK_ALIGNMENT), gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL), gl.getParameter(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL)] as [number, number, boolean, boolean];
    gl.activeTexture(gl.TEXTURE0);
    const before = gl.getParameter(gl.TEXTURE_BINDING_2D) as WebGLTexture | null;
    gl.bindTexture(gl.TEXTURE_2D, shadow);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, SHADOW_SIZE, SHADOW_SIZE, 0, gl.RED, gl.UNSIGNED_BYTE, m.shadow);
    for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) {
      gl.texParameteri(gl.TEXTURE_2D, key, value);
    }
    // Put back what the map had set, since it remembers its own settings.
    gl.bindTexture(gl.TEXTURE_2D, before);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, packing);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, flipped);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premultiplied);
    gl.activeTexture(unit);
    return { vao, count: m.index.length, shadow, shadowBox: m.shadowBox, buffers, since: performance.now() };
  }

  render(gl: WebGL2RenderingContext, { defaultProjectionData }: CustomRenderMethodInput): void {
    const { map, solid, flat } = this;
    if (!map || !solid || !flat || map.getZoom() < FIRST_ZOOM) return;
    const now = performance.now();
    const main = defaultProjectionData.mainMatrix as ArrayLike<number>;
    let rising = false;
    const drawn = this.shown.flatMap((p) => {
      const r = this.ready.get(p.id);
      if (!r) return [];
      const t = this.calm ? 1 : Math.min(1, (now - r.since) / RISE_MS);
      rising ||= t < 1;
      return [{ p, r, rise: 1 - (1 - t) ** 3, matrix: this.matrix(map, p, main) }];
    });

    gl.disable(gl.CULL_FACE);
    gl.disable(gl.STENCIL_TEST);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    gl.useProgram(flat);
    gl.depthMask(false);
    gl.bindVertexArray(this.quad!);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(gl.getUniformLocation(flat, 'u_shadow'), 0);
    for (const { r, rise, matrix } of drawn) {
      gl.bindTexture(gl.TEXTURE_2D, r.shadow);
      gl.uniformMatrix4fv(gl.getUniformLocation(flat, 'u_matrix'), false, matrix);
      gl.uniform4fv(gl.getUniformLocation(flat, 'u_box'), r.shadowBox);
      gl.uniform1f(gl.getUniformLocation(flat, 'u_rise'), rise);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    gl.useProgram(solid);
    gl.depthMask(true);
    for (const { p, r, rise, matrix } of drawn) {
      const towards = (90 - SUN.bearing - p.turn) * rad;
      const across = Math.cos(SUN.above * rad);
      gl.uniformMatrix4fv(gl.getUniformLocation(solid, 'u_matrix'), false, matrix);
      gl.uniform3f(gl.getUniformLocation(solid, 'u_sun'), Math.cos(towards) * across, Math.sin(SUN.above * rad), -Math.sin(towards) * across);
      gl.uniform1f(gl.getUniformLocation(solid, 'u_floor'), p.floor);
      gl.uniform1f(gl.getUniformLocation(solid, 'u_height'), p.height);
      gl.uniform1f(gl.getUniformLocation(solid, 'u_rise'), Math.max(rise, 0.001));
      gl.bindVertexArray(r.vao);
      gl.drawElements(gl.TRIANGLES, r.count, gl.UNSIGNED_INT, 0);
    }
    gl.bindVertexArray(null);
    if (rising) map.triggerRepaint();
  }

  /** From the model's metres to the screen. Worked out in full precision, then rounded once. */
  private matrix(map: MapLibre, p: Placement, main: ArrayLike<number>): Float32Array {
    const at = MercatorCoordinate.fromLngLat([p.at[0], p.at[1]]);
    const s = at.meterInMercatorCoordinateUnits() * enlarged(map, p);
    const [c, n] = [Math.cos(p.turn * rad) * s, Math.sin(p.turn * rad) * s];
    const model = [c, -n, 0, 0, 0, 0, s, 0, n, c, 0, 0, at.x, at.y, 0, 1];
    const out = new Float32Array(16);
    for (let col = 0; col < 4; col++) {
      for (let row = 0; row < 4; row++) {
        let sum = 0;
        for (let k = 0; k < 4; k++) sum += main[k * 4 + row] * model[col * 4 + k];
        out[col * 4 + row] = sum;
      }
    }
    return out;
  }

  /** The place whose model is under a point on the screen. */
  under(point: PointLike): string | undefined {
    const map = this.map;
    if (!map || map.getZoom() < FIRST_ZOOM) return undefined;
    const [x, y] = Array.isArray(point) ? point : [point.x, point.y];
    let best: { place: string; far: number } | undefined;
    for (const p of this.shown) {
      if (!this.ready.has(p.id)) continue;
      const foot = map.project([p.at[0], p.at[1]]);
      const top = topOnScreen(map, p);
      const reach = Math.max(18, ((p.size * enlarged(map, p)) / metresPerPixel(map, p.at[1])) * (p.height >= p.size ? 0.28 : 0.5));
      const far = Math.hypot((x - foot.x) / reach, y > foot.y ? (y - foot.y) / (reach * 0.8) : y < foot.y - top ? (foot.y - top - y) / 14 : 0);
      if (far <= 1 && (!best || far < best.far)) best = { place: p.place, far };
    }
    return best?.place;
  }

  /** Stops building. The map doesn't call `onRemove` when it is itself removed, so whoever made the layer calls this. */
  close(): void {
    this.builders.close();
    this.gl = undefined;
    this.map = undefined;
  }

  onRemove(_map: MapLibre, gl: WebGL2RenderingContext): void {
    this.close();
    for (const r of this.ready.values()) {
      gl.deleteVertexArray(r.vao);
      gl.deleteTexture(r.shadow);
      r.buffers.forEach((b) => gl.deleteBuffer(b));
    }
    this.ready.clear();
    gl.deleteVertexArray(this.quad ?? null);
    gl.deleteBuffer(this.corners ?? null);
    gl.deleteProgram(this.solid ?? null);
    gl.deleteProgram(this.flat ?? null);
  }
}
