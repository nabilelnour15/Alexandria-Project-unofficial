/** Builds a light version of a landmark for the city map: one mesh, plain colours, no images. */
import type { ModelId } from '@/data/placesData';
import { surfaces, type Surface } from '@/components/landmarks/engine/materials';
import { buildModel } from '@/components/landmarks/models';
import { SHADOW_SIZE } from './shadowSize';
import { linear } from '@/components/landmarks/engine/kit';

export interface MiniatureJob {
  readonly model: ModelId;
  readonly step: number;
  /** Where the shadow of a point 1 m up falls, in the model's own x and z. */
  readonly shade: readonly [number, number];
}
export interface Miniature {
  readonly position: Float32Array;
  /** Bytes, already converted for the screen. */
  readonly color: Uint8Array;
  readonly index: Uint32Array;
  /** The shadow on the ground, SHADOW_SIZE squared, and the box it covers: x, z, width, depth. */
  readonly shadow: Uint8Array;
  readonly shadowBox: readonly [number, number, number, number];
}


/** The average colour of each set of images in public/textures/landmarks. */
const AVERAGE: Record<NonNullable<Surface['maps']>, readonly [number, number, number]> = {
  arabesque: [0.595, 0.461, 0.263], ashlar: [0.768, 0.65, 0.448], asphalt: [0.105, 0.106, 0.106], brick: [0.344, 0.099, 0.05],
  facade: [0.488, 0.447, 0.366], granite: [0.398, 0.301, 0.251], gravel: [0.559, 0.44, 0.269], library: [0.265, 0.275, 0.272],
  limestone: [0.566, 0.408, 0.218], plaster: [0.747, 0.681, 0.561], rock: [0.353, 0.296, 0.206], tiles: [0.427, 0.107, 0.039],
  sea: [0.02, 0.1, 0.16],
};
const toScreen = (v: number) => Math.round(255 * Math.min(1, v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));

function shadowOf(position: number[], index: number[], [sx, sz]: readonly [number, number]): Pick<Miniature, 'shadow' | 'shadowBox'> {
  const n = position.length / 3;
  const flat = new Float32Array(n * 2);
  let [x0, x1, z0, z1] = [Infinity, -Infinity, Infinity, -Infinity];
  for (let i = 0; i < n; i++) {
    const y = Math.max(0, position[i * 3 + 1]);
    const x = (flat[i * 2] = position[i * 3] + y * sx);
    const z = (flat[i * 2 + 1] = position[i * 3 + 2] + y * sz);
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
  }
  // Room round the edge for the blur.
  const pad = Math.max(x1 - x0, z1 - z0) * 0.06;
  [x0, x1, z0, z1] = [x0 - pad, x1 + pad, z0 - pad, z1 + pad];
  const S = SHADOW_SIZE;
  const mask = new Uint8Array(S * S);
  const [kx, kz] = [S / (x1 - x0), S / (z1 - z0)];
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [index[t] * 2, index[t + 1] * 2, index[t + 2] * 2];
    const [ax, ay, bx, by, cx, cy] = [flat[a], flat[a + 1], flat[b], flat[b + 1], flat[c], flat[c + 1]].map((v, i) => (i % 2 ? (v - z0) * kz : (v - x0) * kx));
    const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (!area) continue;
    const [u0, u1] = [Math.floor(Math.min(ax, bx, cx)), Math.ceil(Math.max(ax, bx, cx))];
    const [v0, v1] = [Math.floor(Math.min(ay, by, cy)), Math.ceil(Math.max(ay, by, cy))];
    for (let v = v0; v < v1; v++) {
      for (let u = u0; u < u1; u++) {
        const [px, py] = [u + 0.5, v + 0.5];
        const e0 = ((bx - ax) * (py - ay) - (by - ay) * (px - ax)) / area;
        const e1 = ((cx - bx) * (py - by) - (cy - by) * (px - bx)) / area;
        const e2 = ((ax - cx) * (py - cy) - (ay - cy) * (px - cx)) / area;
        if (e0 >= 0 && e1 >= 0 && e2 >= 0) mask[v * S + u] = 255;
      }
    }
  }
  // Two passes of a small box blur soften the edge.
  let from = mask;
  for (let pass = 0; pass < 2; pass++) {
    const to = new Uint8Array(S * S);
    for (let v = 1; v < S - 1; v++) {
      for (let u = 1; u < S - 1; u++) {
        let sum = 0;
        for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) sum += from[(v + j) * S + u + i];
        to[v * S + u] = sum / 9;
      }
    }
    from = to;
  }
  return { shadow: from, shadowBox: [x0, z0, x1 - x0, z1 - z0] };
}

export function miniature({ model, step, shade }: MiniatureJob): Miniature {
  const position: number[] = [];
  const color: number[] = [];
  const index: number[] = [];
  for (const [id, g] of buildModel(model, { alone: true, smallest: step * 4 })) {
    const surface: Surface = surfaces[id];
    const tint = linear(surface.tint);
    const average = surface.maps ? AVERAGE[surface.maps] : [1, 1, 1];
    const p = g.getAttribute('position').array;
    const c = g.getAttribute('color').array;
    // Corners in the same small cube become one, and triangles that collapse are dropped.
    const seen = new Map<string, number>();
    const corner = (i: number): number => {
      const key = `${Math.round(p[i] / step)},${Math.round(p[i + 1] / step)},${Math.round(p[i + 2] / step)}`;
      const had = seen.get(key);
      if (had !== undefined) return had;
      const at = position.length / 3;
      seen.set(key, at);
      position.push(p[i], p[i + 1], p[i + 2]);
      for (let k = 0; k < 3; k++) color.push(toScreen(c[i + k] * tint[k] * average[k]));
      return at;
    };
    const faces = new Set<string>();
    for (let i = 0; i < p.length; i += 9) {
      const [a, b, d] = [corner(i), corner(i + 3), corner(i + 6)];
      if (a === b || b === d || a === d) continue;
      const key = [a, b, d].sort((m, n) => m - n).join();
      if (faces.has(key)) continue;
      faces.add(key);
      index.push(a, b, d);
    }
    g.dispose();
  }
  return { position: new Float32Array(position), color: new Uint8Array(color), index: new Uint32Array(index), ...shadowOf(position, index, shade) };
}

const scope = self as unknown as { onmessage: (e: MessageEvent<MiniatureJob>) => void; postMessage: (r: Miniature, move: Transferable[]) => void };
scope.onmessage = ({ data }) => {
  const m = miniature(data);
  scope.postMessage(m, [m.position, m.color, m.index, m.shadow].map((a) => a.buffer as ArrayBuffer));
};
