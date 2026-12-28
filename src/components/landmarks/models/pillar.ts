/** Pompey's Pillar and a sphinx. The column's sizes are sourced; its base, capital and the sphinx follow photographs. */
import type { Kit } from '../engine/kit';
import { noise3 } from '../engine/kit';
import { boulder, city, ground, palm, person } from '../engine/scenery';
import { boxCage, ringCage, smooth, type Point } from '../engine/subdivide';
import type { Blueprint } from './types';

/** A worn acanthus leaf standing against the bell of the capital, curling out at its tip. */
const leaf = (k: Kit, h: number, w: number, lean: number) => {
  const at = (u: number, v: number, back: number): Point => {
    const s = u * 2 - 1;
    const lobes = 0.86 + 0.14 * Math.abs(Math.sin(v * Math.PI * 4.5));
    const half = w * (0.62 + 0.45 * Math.sin(Math.PI * Math.min(1, v * 0.9))) * (1 - v ** 7) * lobes;
    const curl = Math.max(0, v - 0.62) / 0.38;
    return [s * half, h * (v - curl * curl * 0.17), lean * v * v + curl * curl * h * 0.24 - s * s * 0.07 - Math.abs(Math.sin(s * 5)) * 0.018 - back];
  };
  k.sheet('graniteDark', 12, 14, (u, v) => at(u, v, 0));
  k.sheet('graniteDark', 12, 14, (u, v) => at(1 - u, v, 0.07));
};

function column(k: Kit) {
  // Sourced: 26.85 m in all, the shaft 20.46 m and 2.71 m across at its foot.
  k.block('graniteDark', 5.4, 0.35, 5.4, {}, 0.08);
  for (const x of [-1.25, 1.25]) for (const z of [-1.25, 1.25]) k.block('limestone', 2.44, 0.55, 2.44, { x, z, y: 0.35 }, 0.07);
  k.block('granite', 4.2, 1.75, 4.2, { y: 0.9 }, 0.12);
  k.block('granite', 4.45, 0.3, 4.45, { y: 2.65 }, 0.1);
  k.block('granite', 3.6, 0.2, 3.6, { y: 2.95 }, 0.05);
  k.lathe('granite', [[1.72, 3.1], [1.8, 3.2], [1.78, 3.32], [1.6, 3.4], [1.52, 3.45], [1.56, 3.56], [1.5, 3.66], [1.355, 3.7]], 56);
  const shaft: [number, number][] = [];
  for (let i = 0; i <= 28; i++) {
    const t = i / 28;
    // A slight swelling, as Roman shafts have.
    shaft.push([1.355 - 0.185 * t ** 1.7, 3.7 + 20.46 * t]);
  }
  k.lathe('granite', shaft, 72);
  k.at({ y: 24.16 }, () => {
    k.lathe('graniteDark', [[1.17, -0.02], [1.32, 0.06], [1.32, 0.18], [1.18, 0.24], [1.16, 0.7], [1.2, 1.3], [1.36, 1.8], [1.62, 2.12], [1.68, 2.2], [0, 2.2]], 48);
    k.sides(8, () => k.at({ z: 1.17, y: 0.2 }, () => leaf(k, 1.06, 0.43, 0.2)));
    k.sides(8, () => k.at({ z: 1.16, y: 0.24 }, () => leaf(k, 1.66, 0.42, 0.34)), 0.5);
    k.sides(4, () => {
      for (const side of [-1, 1]) {
        k.at({ ry: side * 0.09 }, () =>
          k.coil('graniteDark', (t) => {
            if (t < 0.45) return [1.24 + t * 1.75, 1.3 + t * 1.6];
            const a = (t - 0.45) * 17;
            const r = 0.24 * (1 - (t - 0.45) * 1.35);
            return [2.03 + Math.sin(a) * r, 1.78 + Math.cos(a) * r];
          }, (t) => 0.12 - 0.05 * t, 44));
      }
      // The middle of each side carries a boss.
      k.at({ ry: Math.PI / 4 }, () => k.add('graniteDark', smooth(boxCage(0.5, 0.42, 0.42), 2), { y: 2.42, z: 1.62 }));
    }, 0.5);
    // The top slab, with its sides curved in.
    k.sides(4, () => {
      k.sheet('graniteDark', 14, 3, (u, v) => {
        const s = u * 2 - 1;
        const lip = v > 0.4 ? 0.05 : 0;
        return [s * (1.85 + lip), 2.2 + v * 0.49, 1.62 + 0.23 * s * s + lip];
      });
      k.sheet('graniteDark', 14, 1, (u, v) => [(1 - u * 2) * 1.85 * (1 - v), 2.2, (1.62 + 0.23 * (u * 2 - 1) ** 2) * (1 - v)]);
      k.sheet('graniteDark', 14, 1, (u, v) => [(u * 2 - 1) * 1.85 * (1 - v), 2.69, (1.67 + 0.23 * (u * 2 - 1) ** 2) * (1 - v)]);
    });
  });
}

/** A soft tube along x: each ring is [x, y, z, half height, half width]. */
const body = (rings: readonly (readonly [number, number, number, number, number])[]) =>
  ringCage(rings.map(([x, y, z, h, w]) => Array.from({ length: 8 }, (_, i): Point => {
    const a = ((i + 0.5) / 8) * Math.PI * 2;
    return [x, y + Math.cos(a) * h, z + Math.sin(a) * w];
  })));

function sphinx(k: Kit) {
  // Worn granite: small dents all over.
  const worn = ([x, y, z]: Point): Point => {
    const d = (noise3(x * 3, y * 3, z * 3) - 0.5) * 0.045;
    return [x + d, y + d, z + d];
  };
  const part = (rings: Parameters<typeof body>[0]) => k.add('granite', smooth(body(rings), 3, worn));
  // Lying along x, facing +x.
  part([[-2.2, 0.62, 0, 0.3, 0.35], [-2.05, 0.72, 0, 0.66, 0.68], [-1.4, 0.82, 0, 0.84, 0.8], [-0.5, 0.86, 0, 0.8, 0.66], [0.3, 0.98, 0, 0.86, 0.66], [0.85, 1.05, 0, 0.92, 0.68], [1.2, 0.95, 0, 0.72, 0.56], [1.35, 0.9, 0, 0.4, 0.32]]);
  for (const s of [-1, 1]) {
    part([[-2.15, 0.45, s * 0.66, 0.3, 0.16], [-1.8, 0.58, s * 0.74, 0.58, 0.26], [-1.15, 0.56, s * 0.76, 0.56, 0.27], [-0.65, 0.34, s * 0.74, 0.3, 0.2]]);
    part([[-1.1, 0.16, s * 0.84, 0.17, 0.2], [-0.5, 0.17, s * 0.86, 0.18, 0.21], [0, 0.15, s * 0.86, 0.15, 0.19]]);
    part([[0.5, 0.5, s * 0.55, 0.46, 0.24], [1, 0.34, s * 0.56, 0.32, 0.25], [1.8, 0.23, s * 0.55, 0.22, 0.21], [2.35, 0.22, s * 0.55, 0.21, 0.22], [2.72, 0.17, s * 0.55, 0.15, 0.2]]);
    for (const t of [-0.1, 0, 0.1]) part([[2.5, 0.16, s * 0.55 + t, 0.12, 0.05], [2.68, 0.15, s * 0.55 + t, 0.13, 0.055], [2.82, 0.1, s * 0.55 + t, 0.08, 0.045]]);
  }
  k.coil('granite', (t) => [-2.25 + 0.5 * t, 0.35 - 0.2 * t], () => 0.09, 10, { z: 0.72, ry: 0.1 });
  // Head: neck, face, chin, and the striped royal headcloth.
  k.at({ x: 0.98, y: 1.62 }, () => {
    k.add('granite', smooth(body([[-0.25, 0.1, 0, 0.45, 0.34], [0.05, 0.42, 0, 0.5, 0.34], [0.3, 0.55, 0, 0.42, 0.31], [0.43, 0.54, 0, 0.32, 0.24], [0.48, 0.52, 0, 0.2, 0.14]]), 3, worn));
    k.add('granite', smooth(body([[0.4, 0.56, 0, 0.13, 0.05], [0.53, 0.5, 0, 0.09, 0.055], [0.57, 0.47, 0, 0.04, 0.035]]), 2));
    k.add('granite', smooth(boxCage(0.12, 0.1, 0.24), 2), { x: 0.46, y: 0.345 });
    k.add('granite', smooth(boxCage(0.16, 0.16, 0.24), 2), { x: 0.42, y: 0.18 });
    for (const s of [-1, 1]) {
      k.add('granite', smooth(boxCage(0.1, 0.06, 0.17), 2), { x: 0.445, y: 0.66, z: s * 0.13 });
      k.add('granite', smooth(boxCage(0.1, 0.24, 0.07), 2), { x: 0.16, y: 0.55, z: s * 0.36 });
    }
    // The cloth: a solid mass behind the face, with fine pleats, and two ends falling to the chest.
    const layer = (y: number, x: number, deep: number, wide: number): Point[] =>
      Array.from({ length: 8 }, (_, i) => {
        const a = (-(i + 0.5) / 8) * Math.PI * 2;
        return [x + Math.cos(a) * deep, y, Math.sin(a) * wide];
      });
    const pleats = ([x, y, z]: Point): Point => {
      const f = 1 + 0.022 * Math.sin((y + Math.abs(z) * 0.5) * 62);
      return [x * f, y, z * f];
    };
    k.add('granite', smooth(ringCage([layer(-0.42, -0.02, 0.3, 0.5), layer(-0.3, 0, 0.36, 0.7), layer(0.1, 0.02, 0.38, 0.74), layer(0.5, 0.05, 0.42, 0.62), layer(0.82, 0.05, 0.44, 0.44), layer(1, 0.02, 0.3, 0.28)]), 4, pleats), {}, { tint: 0.8 });
    for (const s of [-1, 1]) k.add('granite', smooth(boxCage(0.2, 1, 0.34), 4, pleats), { x: 0.3, y: -0.42, z: s * 0.4, rz: 0.1 }, { tint: 0.8 });
    k.lathe('graniteDark', [[0.4, 0], [0.42, 0.04], [0.4, 0.08]], 32, { x: 0.02, y: 0.76, rz: -0.12 });
  });
}

function site(k: Kit) {
  ground(k, 'gravel', 32, 4000, -0.12, 0.35);
  city(k, 112, 380);
  k.at({ x: 11, z: 1, ry: -Math.PI / 5 }, () => {
    // Big sloping base, a corniced plinth, then the sphinx on its slab.
    const slope = (w: number, d: number, w2: number, d2: number, y: number, h: number) =>
      k.sides(4, (i) => {
        const [a, b, a2, b2] = i % 2 ? [d, w, d2, w2] : [w, d, w2, d2];
        k.sheet('ashlar', 6, 2, (u, v) => [(u - 0.5) * (a + (a2 - a) * v), y + h * v, (b + (b2 - b) * v) / 2]);
      });
    slope(9.2, 6, 7.6, 4.4, -0.2, 1.1);
    k.block('ashlar', 7.6, 0.25, 4.4, { y: 0.85 }, 0.06);
    k.block('limestonePale', 6.5, 1.25, 3, { y: 1.1 }, 0.05);
    k.block('limestonePale', 6.75, 0.16, 3.25, { y: 2.3 }, 0.05);
    k.block('limestonePale', 7, 0.16, 3.5, { y: 2.46 }, 0.06);
    k.block('granite', 5.7, 0.36, 2.3, { y: 2.62 }, 0.06);
    k.at({ y: 2.96, x: -0.2 }, () => sphinx(k));
  });
  // What is left of the temple: low walls, drums and blocks.
  const wall = (x: number, z: number, n: number, ry: number) =>
    k.at({ x, z, ry }, () => {
      for (let row = 0; row < 3; row++) for (let i = 0; i < n - row * 2; i++) if (k.rand() > row * 0.22) k.block('limestone', 1.05 * k.rand(0.9, 1), 0.5, 0.75, { x: (i - n / 2 + row) * 1.08 + (row % 2) * 0.5, y: row * 0.5 - 0.05, ry: k.rand(-0.03, 0.03) }, 0.07, { tint: k.rand(0.84, 1.08) });
    });
  wall(-11, -8, 12, 0.2);
  wall(-15, 1, 9, 1.5);
  wall(3, -15, 14, -0.06);
  wall(17, -11, 8, 0.7);
  for (const [x, z, r, h, lying] of [[-8, 5.5, 0.55, 1.5, 0], [-10.2, 7, 0.5, 2.6, 1], [7, -9, 0.6, 3, 1], [14, 10, 0.5, 1.1, 0], [-5.5, -11, 0.5, 2, 0]]) {
    k.lathe('graniteDark', [[0, 0], [r, 0.02], [r * 0.96, h], [0, h]], 24, lying ? { x, z, y: r * 0.85, rz: Math.PI / 2, ry: x } : { x, z, y: -0.1 });
  }
  for (let i = 0; i < 46; i++) {
    const [a, d] = [k.rand(0, 6.28), k.rand(8, 29)];
    const [x, z] = [Math.cos(a) * d, Math.sin(a) * d];
    if (Math.hypot(x - 11, z - 1) < 6.5) continue;
    if (k.rand() > 0.45) k.block('limestone', k.rand(0.5, 1.4), k.rand(0.35, 0.7), k.rand(0.5, 0.9), { x, z, y: -0.15, ry: k.rand(0, 3), rx: k.rand(-0.1, 0.1) }, 0.08, { tint: k.rand(0.8, 1.05) });
    else boulder(k, x, 0, z, k.rand(0.3, 0.9));
  }
  for (const [x, z, h] of [[-20, -17, 9], [-24, -13, 7], [24, -19, 8.4], [27, -13, 6.8], [-26, 9, 8]]) palm(k, x, -0.1, z, h);
  person(k, 4.4, 0, 3, 2);
  person(k, 5.2, 0, 3.6, -1);
  person(k, -7, 0, 9.5, 1);
}

export const pillar: Blueprint = {
  centre: [2, 10, -2], reach: 36, sunFrom: 66, floor: 0, haze: 0.0022, on: 'land',
  build(k, whole) {
    column(k);
    if (whole) site(k);
  },
};
