/** The Citadel of Qaitbay. Sizes marked "sourced" are in data/landmarkModels.ts. */
import { BufferGeometry, Float32BufferAttribute, Shape, Vector2 } from 'three';
import type { Kit, Opening } from '../engine/kit';
import { distanceTo, palm, person, rubble, sea } from '../engine/scenery';
import type { Blueprint } from './types';

const OUTLINE: readonly (readonly [number, number])[] = [[-62, -58], [40, -66], [68, -40], [64, 52], [18, 66], [-30, 64], [-64, 40]];
const SEA = -3.4;

const slit = (x: number, y: number, w = 0.55, h = 1.5): Opening => ({ x, y, w, h, top: 'round' });

/** Stone brackets carrying a ledge, along +x and facing +z. */
const brackets = (k: Kit, width: number, y: number, z: number, step: number) => {
  const n = Math.max(2, Math.round(width / step));
  for (let i = 0; i < n; i++) {
    const x = -width / 2 + (width * (i + 0.5)) / n;
    k.block('limestone', step * 0.46, 0.42, 0.42, { x, y, z: z + 0.2 }, 0.05);
    k.block('limestone', step * 0.46, 0.42, 0.78, { x, y: y + 0.42, z: z + 0.38 }, 0.05);
  }
};

/** A small box jutting from the wall, from which defenders guarded its foot. */
const guardBox = (k: Kit, x: number, y: number, z: number, w = 2.6) => {
  k.at({ x, z }, () => {
    brackets(k, w, y - 0.84, 0, 0.75);
    k.wall('limestone', w, 2.3, 0.3, [slit(0, 0.7, 0.3, 1)], { y, z: 1 });
    for (const s of [-1, 1]) k.box('limestone', 0.3, 2.3, 0.72, { x: s * (w / 2 - 0.15), y, z: 0.36 });
    k.block('limestone', w + 0.2, 0.22, 1.2, { y: y + 2.3, z: 0.5 }, 0.05);
  });
};

const turret = (k: Kit, x: number, z: number) => {
  k.at({ x, z }, () => {
    k.lathe('limestone', [[3.45, 0], [3.3, 1.2], [3.12, 14.6]], 40);
    for (let i = 0; i < 22; i++) {
      k.at({ ry: (i / 22) * Math.PI * 2 }, () => {
        k.block('limestone', 0.42, 0.4, 0.4, { y: 14.3, z: 3.24 }, 0.05);
        k.block('limestone', 0.42, 0.4, 0.66, { y: 14.7, z: 3.34 }, 0.05);
      });
    }
    // The wider top storey, hollow behind its battlements.
    k.lathe('limestone', [[3.1, 15.1], [3.72, 15.1], [3.72, 18.3], [3.1, 18.3], [3.1, 17.4], [0, 17.4]], 40);
    k.lathe('limestone', [[3.72, 17.0], [3.84, 17.02], [3.84, 17.22], [3.72, 17.24]], 40);
    for (let i = 0; i < 12; i++) k.at({ ry: (i / 12) * Math.PI * 2 }, () => k.block('limestone', 1.05, 1.35, 0.6, { y: 18.3, z: 3.4 }, 0.08, { tint: k.rand(0.9, 1.06) }));
    k.sides(8, () => k.box('dark', 0.28, 1.2, 0.1, { y: 8.4, z: 3.17 }), 0.5);
  });
};

const flag = (k: Kit, x: number, y: number, z: number) => {
  k.drum('white', 0.05, 0.08, 9, 10, { x, y, z });
  const bands = [[0.62, 0.02, 0.03], [1, 1, 1], [0.02, 0.02, 0.02]] as const;
  bands.forEach((tint, b) => {
    const p: number[] = [];
    const wave = (u: number) => Math.sin(u * 5.2) * 0.2 * u;
    for (let i = 0; i < 14; i++) {
      const [a, c] = [i / 14, (i + 1) / 14];
      const [y0, y1] = [2.1 - b * 0.7, 1.4 - b * 0.7];
      const q = [[a, y0], [a, y1], [c, y1], [c, y0]].map(([u, v]) => [u * 3.2, v - u * 0.25, wave(u)]);
      p.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3], ...q[0], ...q[2], ...q[1], ...q[0], ...q[3], ...q[2]);
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(p, 3));
    g.computeVertexNormals();
    k.add('white', g, { x: x + 0.06, y: y + 6.7, z, ry: 0.5 }, { tint: [...tint] });
  });
};

function keep(k: Kit) {
  // Sourced: 30 x 30 m, 17 m high, three floors, round corner turrets.
  const half = 15;
  k.sides(4, (i) => {
    const front = i === 0;
    const openings: Opening[] = [];
    for (const [y, xs] of [[3.2, [-10, -5.8, 5.8, 10]], [8.2, [-10.2, -7, 7, 10.2]], [12.4, [-8.6, 8.6]]] as const) for (const x of xs) openings.push(slit(x, y));
    if (front) openings.push({ x: 0, y: 0, w: 2.7, h: 5.2, top: 'pointed' }, { x: -1.05, y: 11.2, w: 1.5, h: 4, top: 'round' }, { x: 1.05, y: 11.2, w: 1.5, h: 4, top: 'round' });
    else openings.push(slit(0, 3.2), slit(0, 8.2, 0.8, 2));
    k.wall('limestone', half * 2, 17, 1.5, openings, { z: half }, 'dark', front ? 1.2 : 0.8);
    for (const o of openings) if (o.w < 1) k.block('limestonePale', o.w + 0.7, 0.26, 0.2, { x: o.x, y: o.y - 0.28, z: half + 0.04 }, 0.04);
    k.merlons('limestone', [-half + 3.2, half - 0.35], [half - 3.2, half - 0.35], 17, [1.15, 1.45, 0.7], 0.95);
    // A string course under the battlements.
    k.block('limestone', half * 2 - 5.6, 0.24, 0.3, { y: 16.55, z: half + 0.08 }, 0.07);
    guardBox(k, front ? -6.4 : -5, 13.2, half);
    guardBox(k, front ? 6.4 : 5, 13.2, half);
    if (front) {
      k.frameOf('limestonePale', { x: 0, y: 0, w: 2.7, h: 5.2, top: 'pointed' }, 0.55, 0.16, { z: half });
      k.frameOf('graniteDark', { x: 0, y: 0, w: 3.9, h: 6.6, top: 'pointed' }, 0.45, 0.1, { z: half });
      for (const x of [-1.05, 1.05]) k.frameOf('limestonePale', { x, y: 11.2, w: 1.5, h: 4, top: 'round' }, 0.24, 0.12, { z: half });
      k.drum('marble', 0.13, 0.15, 3.1, 14, { y: 11.2, z: half - 0.2 });
      guardBox(k, 0, 7.9, half, 3.6);
      for (let s = 0; s < 4; s++) k.block('limestonePale', 5.4 - s * 0.6, 0.18, 2.6 - s * 0.6, { y: s * 0.18, z: half + 1.2 - s * 0.3 }, 0.04);
      k.at({ y: 0.72, z: half - 0.75 }, () => {
        k.box('wood', 2.6, 4.4, 0.1);
        for (const y of [0.6, 1.7, 2.8]) k.box('iron', 2.5, 0.12, 0.14, { y });
      });
    }
  });
  for (const [x, z] of [[half, half], [-half, half], [half, -half], [-half, -half]]) turret(k, x, z);
  k.box('paving', 27.4, 0.3, 27.4, { y: 15.9 });
  // The square building on the roof, with the small dome beside it.
  k.at({ x: -2, z: -3.4, y: 16.1 }, () => {
    for (const [w, d, turns] of [[11, 10, [0, 2]], [10, 11, [1, 3]]] as const) {
      for (const t of turns) k.at({ ry: (t * Math.PI) / 2 }, () => {
        k.wall('limestone', w, 5.6, 0.7, [slit(-2.6, 1.6, 0.5, 1.4), slit(2.6, 1.6, 0.5, 1.4)], { z: d / 2 });
        k.merlons('limestone', [-w / 2 + 0.3, d / 2 - 0.3], [w / 2 - 0.3, d / 2 - 0.3], 5.6, [1, 1.2, 0.6], 0.8);
      });
    }
    k.box('paving', 9.8, 0.2, 8.8, { y: 5 });
  });
  k.at({ x: 7.6, z: -7.8, y: 16.1 }, () => {
    k.drum('limestone', 2.4, 2.5, 1.8, 8, { ry: Math.PI / 8 });
    k.lathe('limestonePale', [[2.25, 1.8], [2.3, 2.3], [2.2, 3.1], [1.85, 3.9], [1.2, 4.6], [0.5, 5], [0, 5.12]], 36);
    k.lathe('bronze', [[0.05, 5], [0.05, 5.4], [0.16, 5.5], [0.16, 5.62], [0.04, 5.75], [0.02, 6.4], [0, 6.42]], 12);
  });
  flag(k, 1.5, 21.6, -1);
}

function walls(k: Kit) {
  // About 17,550 m2 (sourced) inside an outline drawn from photographs.
  OUTLINE.forEach((a, i) => {
    const b = OUTLINE[(i + 1) % OUTLINE.length];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    // Local +z looks outwards.
    const ry = -Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI;
    k.at({ x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, ry }, () => {
      const n = Math.floor(length / 7.5);
      const holes: Opening[] = Array.from({ length: n }, (_, j) => ({ x: -length / 2 + (length * (j + 0.5)) / n, y: 4.6, w: 0.95, h: 1.5, top: 'round' as const }));
      k.wall('limestone', length, 11, 1.6, holes, { y: -3, z: 2 }, 'dark', 1);
      k.box('limestone', length, 8, 0.8, { z: -1.6 });
      k.box('paving', length, 0.25, 3, { y: 7.1, z: -0.1 });
      k.merlons('limestone', [-length / 2 + 4, 1.6], [length / 2 - 4, 1.6], 8, [1.35, 1.3, 0.8], 1);
      k.block('limestone', length - 7, 0.26, 0.3, { y: 7.5, z: 2.06 }, 0.08);
    });
    k.at({ x: a[0], z: a[1], y: -3 }, () => {
      k.lathe('limestone', [[5.3, 0], [4.9, 2.5], [4.6, 11.6], [4.85, 11.9], [4.85, 12.4], [4.2, 12.4], [4.2, 11.7], [0, 11.7]], 36);
      for (let m = 0; m < 12; m++) k.at({ ry: (m / 12) * Math.PI * 2 }, () => k.block('limestone', 1.2, 1.25, 0.65, { y: 12.4, z: 4.5 }, 0.08, { tint: k.rand(0.9, 1.06) }));
    });
  });
  const court = new Shape(OUTLINE.map(([x, z]) => new Vector2(x, -z)));
  k.slab('paving', court, 3, { rx: -Math.PI / 2 });

  // The long vaulted rooms built against the walls.
  const rooms = (w: number, x: number, z: number, ry: number) =>
    k.at({ x, z, ry }, () => {
      const n = Math.floor(w / 4.6);
      const doors: Opening[] = Array.from({ length: n }, (_, i) => ({ x: -w / 2 + (w * (i + 0.5)) / n, y: 0, w: 2.7, h: 3.7, top: 'round' as const }));
      k.wall('limestone', w, 5.2, 0.9, doors, { z: 4.5 }, 'dark', 0.85);
      k.box('limestone', w, 5.2, 7.6, { z: -0.3 });
      k.block('limestonePale', w + 0.5, 0.35, 9.5, { y: 5.2 }, 0.1);
      k.box('limestone', w, 0.7, 0.4, { y: 5.5, z: 4.4 });
      for (const d of doors) k.frameOf('limestonePale', d, 0.3, 0.08, { z: 4.5 });
    });
  rooms(75, -12, -53, 0.07);
  rooms(60, 57, 6, -Math.PI / 2 - 0.04);
  rooms(40, -20, 55, Math.PI);

  // A lower wall in front of the tower, stepping the court down to the sea.
  k.box('limestone', 58, 3.4, 2.4, { x: 2, z: 31 });
  k.merlons('limestone', [-27, 31.7], [-5, 31.7], 3.4, [1.15, 1, 0.7], 0.9);
  k.merlons('limestone', [9, 31.7], [31, 31.7], 3.4, [1.15, 1, 0.7], 0.9);
  k.box('limestone', 2.4, 3.4, 32, { x: 31, z: 15 });
  for (let i = 0; i < 9; i++) k.block('limestonePale', 9, 0.2, 0.6, { x: 2, y: i * 0.2, z: 35 - i * 0.42 }, 0.03);

  // The garden.
  k.box('grass', 28, 0.25, 40, { x: -41, z: -8 });
  for (const [x, z, w, d] of [[-41, 12.4, 29, 0.6], [-41, -28.4, 29, 0.6], [-26.7, -8, 0.6, 41], [-55.3, -8, 0.6, 41]]) k.block('limestonePale', w, 0.5, d, { x, z }, 0.06);
  for (const [x, z, h] of [[-50, -22, 8], [-42, -24, 6.6], [-32, -20, 7.6], [-48, -5, 7], [-36, 0, 8.4], [-45, 7, 6.4], [-31, -8, 5.8], [-52, -14, 6]]) palm(k, x, 0.2, z, h);

  // The rock it stands on, and the boulders and sea-worn blocks thrown round it.
  const shelf = new Shape(OUTLINE.map(([x, z]) => new Vector2(x * 1.13, -z * 1.13)));
  k.slab('rock', shelf, 3, { y: -2.4, rx: -Math.PI / 2 }, {}, 4, 0.6);
  rubble(k, OUTLINE, 3, 19, 620, -3.3, [1.1, 3.1]);
  for (let i = 0; i < 170; i++) {
    const e = Math.floor(k.rand(0, OUTLINE.length));
    const [a, b] = [OUTLINE[e], OUTLINE[(e + 1) % OUTLINE.length]];
    const t = k.rand();
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const out = k.rand(6, 17);
    const c = k.rand(0.8, 1.1);
    const size = k.rand(1.4, 2.3);
    k.block('rock', size * 1.3, size, size, {
      x: a[0] + (b[0] - a[0]) * t + ((b[1] - a[1]) / l) * out, z: a[1] + (b[1] - a[1]) * t - ((b[0] - a[0]) / l) * out,
      y: k.rand(-3.6, -2), rx: k.rand(-0.35, 0.35), ry: k.rand(0, 6), rz: k.rand(-0.35, 0.35),
    }, 0.14, { tint: [c * 1.12, c * 1.02, c * 0.9] });
  }
  sea(k, SEA, 190, distanceTo(OUTLINE.map(([x, z]) => [x * 1.17, z * 1.17] as const)));
  for (const [x, z, y] of [[4, 11, 0.02], [6, 12.5, 0.02], [-8, 40, 0.02], [20, 22, 0.02], [21.2, 22.5, 0.02], [40, 38, 0.02], [-20, 8, 0.02], [44, 20, 0.02]]) person(k, x, y, z, k.rand(0, 6));
}

export const qaitbay: Blueprint = {
  centre: [0, 5, 0], reach: 100, sunFrom: 74, floor: SEA, haze: 0.0011, on: 'sea',
  build(k, whole) {
    k.at({ z: whole ? -8 : 0 }, () => keep(k));
    if (whole) walls(k);
  },
};
