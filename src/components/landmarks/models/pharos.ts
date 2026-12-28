/** The Pharos, as it may have looked. The widths are sourced; almost everything else is a guess. */
import { acrossFlats, type Kit, type Opening } from '../engine/kit';
import { person, rubble, sea } from '../engine/scenery';
import { ringCage, smooth, type Point } from '../engine/subdivide';
import type { Blueprint } from './types';

const SEA = -7.2;

/** A row of small blocks under a ledge. */
const dentils = (k: Kit, w: number, y: number, z: number, step = 0.9) => {
  const n = Math.round(w / step);
  for (let i = 0; i < n; i++) k.block('ashlarPale', step * 0.5, step * 0.55, 0.5, { x: -w / 2 + ((i + 0.5) * w) / n, y, z: z + 0.15 }, 0.03);
};

/** A plain robed figure in bronze, one arm raised with a staff. */
const statue = (k: Kit, y: number, h: number) => {
  const ring = (at: number, w: number, d: number, turn = 0, dx = 0): Point[] =>
    Array.from({ length: 8 }, (_, i) => {
      const a = (-i / 8) * Math.PI * 2 + turn;
      const fold = 1 + (at < 0.5 ? 0.12 * (i % 2 ? 1 : -1) : 0);
      return [Math.cos(a) * w * fold + dx, at, Math.sin(a) * d * fold] as const;
    });
  k.at({ y, s: h / 1.02 }, () => {
    k.add('bronze', smooth(ringCage([ring(0, 0.15, 0.13), ring(0.05, 0.15, 0.13), ring(0.3, 0.12, 0.1), ring(0.5, 0.11, 0.085), ring(0.62, 0.1, 0.075), ring(0.74, 0.14, 0.085), ring(0.82, 0.13, 0.075), ring(0.85, 0.045, 0.045), ring(0.88, 0.042, 0.045)]), 3));
    k.add('bronze', smooth(ringCage([ring(0.86, 0.04, 0.045), ring(0.9, 0.062, 0.072), ring(0.96, 0.068, 0.078), ring(1.02, 0.045, 0.05)]), 3));
    k.coil('bronze', (t) => [0.13 + 0.13 * t, 0.8 + 0.2 * t * t], (t) => 0.034 - 0.012 * t, 12);
    k.coil('bronze', (t) => [-0.13 - 0.05 * Math.sin(t * 3), 0.8 - 0.3 * t], (t) => 0.036 - 0.012 * t, 12);
    k.drum('bronze', 0.008, 0.008, 1.12, 8, { x: 0.27 });
  });
};

function tower(k: Kit) {
  // Sourced: 30 m square, narrowing as it rises.
  const lean = Math.atan2(1.75, 60);
  k.sides(4, (i) => {
    const rows = [9, 15.2, 21.4, 27.6, 33.8, 40, 46.2, 52.4];
    const openings: Opening[] = rows.flatMap((y) => [-8.4, -2.8, 2.8, 8.4].map((x) => ({ x, y, w: 1, h: 2.3, top: 'round' as const })));
    if (i === 0) openings.push({ x: 0, y: 0, w: 3.2, h: 6.4, top: 'round' });
    k.at({ z: 15, rx: -lean }, () => {
      k.wall('ashlarPale', 30, 60, 1.6, openings, {}, 'dark', 0.9, 26.5);
      for (const o of openings) {
        k.frameOf('limestonePale', o, o.w > 2 ? 0.7 : 0.26, 0.12);
        if (o.w < 2) k.block('limestonePale', o.w + 0.8, 0.24, 0.34, { x: o.x, y: o.y - 0.24, z: 0.06 }, 0.04);
      }
      for (const [y, w] of [[7, 29.7], [31.2, 28.3], [57.6, 26.9]]) k.block('limestonePale', w, 0.5, 0.5, { y, z: 0.12 }, 0.12);
      if (i === 0) {
        k.at({ z: -0.8 }, () => {
          k.box('wood', 3.1, 6.2, 0.12);
          for (const y of [0.8, 2.6, 4.4]) k.box('bronze', 3, 0.22, 0.18, { y });
        });
      }
    });
    // The terrace round the foot of the second stage.
    dentils(k, 26.6, 59.4, 13.25);
    k.block('limestonePale', 28.4, 0.8, 2, { y: 60, z: 13.2 }, 0.14);
    k.block('limestonePale', 29, 0.6, 2.4, { y: 60.8, z: 13.3 }, 0.16);
    k.box('ashlarPale', 27.4, 1.1, 0.5, { y: 61.4, z: 13.6 });
    k.merlons('ashlarPale', [-13.2, 13.6], [13.2, 13.6], 62.5, [1.3, 1, 0.5], 1.05);
    if (i === 0) for (let s = 0; s < 6; s++) k.block('limestonePale', 9 - s * 0.7, 0.2, 4.6 - s * 0.62, { y: s * 0.2 - 0.02, z: 17 - s * 0.31 }, 0.04);
  });
  k.box('paving', 27, 0.5, 27, { y: 60.8 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.at({ x: x * 13.4, z: z * 13.4, y: 61.4 }, () => {
    k.block('limestonePale', 1.7, 2.4, 1.7, {}, 0.1);
    k.lathe('bronze', [[0, 0], [0.5, 0.05], [0.22, 0.4], [0.3, 0.8], [0.75, 1.3], [0.85, 1.7], [0.7, 1.72], [0, 1.5]], 20, { y: 2.4 });
  });

  // Sourced: an eight-sided stage 16.4 m across.
  const side = 16.4 * Math.tan(Math.PI / 8);
  const slope = Math.atan2(0.5, 28);
  k.at({ y: 61.3 }, () => {
    k.sides(8, (i) => {
      const openings: Opening[] = [4.2, 12, 19.8].map((y) => ({ x: 0, y, w: 1.5, h: 3.6, top: 'round' as const }));
      k.at({ z: 8.2, rx: -slope }, () => {
        k.wall('ashlarPale', side, 28.7, 1, openings, {}, 'dark', 0.8, side * (15.4 / 16.4));
        for (const o of openings) {
          k.frameOf('limestonePale', o, 0.34, 0.13);
          k.block('limestonePale', 2.6, 0.28, 0.4, { y: o.y - 0.28, z: 0.08 }, 0.05);
        }
        for (const y of [2, 10, 17.8]) k.block('limestonePale', side - 0.1, 0.4, 0.36, { y, z: 0.08 }, 0.1);
      });
      if (i % 2 === 0) k.at({ ry: Math.PI / 8, z: 0 }, () => k.drum('limestonePale', 0.3, 0.38, 28.4, 14, { z: acrossFlats(15.6, 8) }));
      dentils(k, side * 0.94, 28, 7.72, 0.7);
      k.block('limestonePale', 7.1, 0.7, 1.6, { y: 28.5, z: 7.7 }, 0.14);
      k.box('ashlarPale', 7, 1.1, 0.4, { y: 29.2, z: 8.2 });
      k.merlons('ashlarPale', [-3.3, 8.2], [3.3, 8.2], 30.3, [0.95, 0.8, 0.4], 0.75);
    });
    k.drum('paving', acrossFlats(15.8, 8), acrossFlats(15.8, 8), 0.5, 8, { y: 28.6, ry: Math.PI / 8 });
  });

  // Sourced: a round stage 8.7 m across.
  k.at({ y: 90.4 }, () => {
    k.lathe('ashlarPale', [[4.35, 0], [4.35, 0.8], [4.2, 1], [4.05, 8.9]], 56);
    k.lathe('limestonePale', [[4.05, 8.9], [4.3, 9.1], [4.35, 9.4], [4.75, 9.7], [4.8, 10.2], [3.6, 10.25], [0, 10.25]], 56);
    k.sides(8, () => {
      const o: Opening = { x: 0, y: 2.6, w: 1.1, h: 3.6, top: 'round' };
      k.at({ z: 4.12 }, () => {
        k.box('dark', 1.1, 3, 0.2, { y: 2.6 });
        k.drum('dark', 0.55, 0.55, 0.2, 20, { y: 5.6, z: -0.1, rx: Math.PI / 2 });
        k.frameOf('limestonePale', o, 0.3, 0.16, { z: 0.06 });
      });
    });
    // The lantern: columns round the fire, under a cone.
    k.at({ y: 10.25 }, () => {
      k.lathe('limestonePale', [[4.3, 0], [4.3, 0.3], [4, 0.35], [4, 0.6], [0, 0.6]], 48);
      k.sides(10, () => {
        k.lathe('marble', [[0.44, 0.6], [0.44, 0.75], [0.36, 0.85], [0.4, 0.95], [0.31, 1.05], [0.27, 3.5], [0.34, 3.6], [0.3, 3.7], [0.44, 3.95], [0.46, 4.1]], 18, { z: 3.45 });
      });
      k.lathe('bronze', [[0.5, 0.6], [0.3, 0.8], [0.3, 1.2], [1.3, 1.7], [1.5, 2], [1.35, 2.02], [0, 1.7]], 32);
      for (let i = 0; i < 13; i++) {
        const [a, r] = [i * 2.4, Math.sqrt(i / 13) * 0.95];
        const h = 1.7 - r * 0.95 + k.rand(-0.2, 0.25);
        k.lathe('fire', [[0.05, 0], [0.24, 0.25 * h], [0.2, 0.55 * h], [0.06, 0.9 * h], [0, h]], 8, { x: Math.cos(a) * r, y: 1.75, z: Math.sin(a) * r, rx: k.rand(-0.15, 0.15), rz: k.rand(-0.15, 0.15) });
      }
      k.lathe('limestonePale', [[2.9, 4.1], [4.05, 4.1], [4.05, 4.45], [4.35, 4.6], [4.35, 4.8], [2.9, 4.8], [2.9, 4.1]], 56);
      k.lathe('bronze', [[4.4, 4.8], [4.42, 4.9], [3.3, 5.35], [2, 5.85], [0.9, 6.25], [0.7, 6.5], [0.75, 6.62], [0, 6.62]], 56);
    });
    // The statue makes it 110 m in all.
    statue(k, 16.85, 2.75);
  });
}

function island(k: Kit) {
  // A walled court on the rock, open towards the city.
  const half = 31;
  k.sides(4, (i) => {
    const holes: Opening[] = i === 0 ? [{ x: 0, y: 5, w: 5, h: 6.4, top: 'round' }] : [];
    k.wall('ashlarPale', half * 2, 9.4 + (i === 0 ? 3.4 : 0), 1.4, holes, { y: -5, z: half }, null);
    k.block('limestonePale', half * 2 + 0.8, 0.5, 2.2, { y: -0.4, z: half - 0.4 }, 0.12);
    if (i === 0) k.frameOf('limestonePale', { x: 0, y: 0, w: 5, h: 6.4, top: 'round' }, 0.8, 0.2, { z: half });
    k.merlons('ashlarPale', [-half + 1, half - 0.7], [half - 1, half - 0.7], i === 0 ? 7.8 : 4.4, [1.25, 1.1, 0.7], 1);
    if (i !== 0) {
      // A walk with columns inside the wall.
      const n = 15;
      for (let c = 0; c < n; c++) k.lathe('marble', [[0.42, 0], [0.42, 0.2], [0.3, 0.32], [0.25, 3], [0.36, 3.2], [0.4, 3.4]], 14, { x: -26 + (c * 52) / (n - 1), z: 25.6 });
      k.block('limestonePale', 53, 0.5, 0.8, { y: 3.4, z: 25.6 }, 0.08);
      k.box('tiles', 54, 0.16, 5.6, { y: 4.1, z: 27.7, rx: 0.1 });
    }
  });
  k.box('paving', 61.4, 5, 61.4, { y: -5 });
  const shore: [number, number][] = Array.from({ length: 16 }, (_, i) => {
    const a = (-i / 16) * Math.PI * 2;
    const r = 47 + ((i * 7) % 5) * 1.6;
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
  k.lathe('rock', [[60, -10], [52, -7.6], [46, -6], [42, -5.2], [0, -5]], 40);
  rubble(k, shore, -8, 14, 520, -7.4, [1.2, 3.6]);
  // Steps down to the landing.
  for (let s = 0; s < 14; s++) k.block('limestonePale', 9, 0.4, 1, { y: -0.4 - s * 0.45, z: 32 + s * 0.8 }, 0.05);
  k.block('ashlarPale', 13, 1.6, 26, { y: -7.4, z: 55 }, 0.2);
  sea(k, SEA, 170, (x, z) => (Math.abs(x) < 7 && z > 0 && z < 69 ? -1 : Math.hypot(x, z) - 52));
  for (const [x, z] of [[4, 24], [5.2, 25], [-10, 23], [21, 21], [-6, 20.5]]) person(k, x, 0, z, k.rand(0, 6));
}

export const pharos: Blueprint = {
  centre: [0, 48, 0], reach: 88, sunFrom: 76, floor: SEA, haze: 0.0011, on: 'sea',
  build(k, whole) {
    tower(k);
    if (whole) island(k);
  },
};
