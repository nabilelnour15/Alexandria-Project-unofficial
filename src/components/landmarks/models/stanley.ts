/** Stanley Bridge. Spans, width and deck depth are sourced; towers, piers and height follow photographs. */
import { Shape } from 'three';
import type { Kit } from '../engine/kit';
import type { SurfaceId } from '../engine/materials';
import { boulder, person, sea } from '../engine/scenery';
import { boxCage, smooth } from '../engine/subdivide';
import type { Blueprint } from './types';

const SPAN = 46;
const HALF = 3 * SPAN;
const ROAD = 8;
const TOWER_Z = 17.6;

const lampPost = (k: Kit, x: number, z: number) =>
  k.at({ x, y: ROAD, z }, () => {
    k.lathe('iron', [[0.26, 0], [0.26, 0.25], [0.16, 0.4], [0.18, 0.9], [0.1, 1.1], [0.075, 5], [0.12, 5.1], [0.05, 5.2], [0.05, 5.9], [0, 5.9]], 12);
    k.sides(4, () => k.coil('iron', (t) => [0.72 * t, 4.9 + 0.32 * Math.sin(t * Math.PI) + 0.1 * t], () => 0.032, 10, {}, 6));
    const globe = (gx: number, gy: number, gz: number) => {
      k.lathe('iron', [[0, 0], [0.12, 0.02], [0.13, 0.1]], 10, { x: gx, y: gy - 0.08, z: gz });
      k.lathe('lamp', [[0.1, 0], [0.2, 0.1], [0.24, 0.24], [0.2, 0.39], [0.1, 0.47], [0, 0.49]], 14, { x: gx, y: gy, z: gz });
    };
    for (const [dx, dz] of [[0.72, 0], [-0.72, 0], [0, 0.72], [0, -0.72]]) globe(dx, 5.05, dz);
    globe(0, 5.95, 0);
  });

const railing = (k: Kit, from: number, to: number, z: number) => {
  const n = Math.max(1, Math.round((to - from) / 5.75));
  const step = (to - from) / n;
  for (let i = 0; i <= n; i++) {
    const x = from + i * step;
    k.block('plaster', 0.72, 1.35, 0.62, { x, y: ROAD, z }, 0.05);
    k.block('plaster', 0.9, 0.18, 0.8, { x, y: ROAD + 1.35, z }, 0.05);
    if (i === n) break;
    const m = x + step / 2;
    k.block('plaster', step - 0.7, 0.35, 0.4, { x: m, y: ROAD, z }, 0.04);
    k.box('iron', step - 0.7, 0.07, 0.09, { x: m, y: ROAD + 1.2, z });
    k.box('iron', step - 0.7, 0.05, 0.06, { x: m, y: ROAD + 0.5, z });
    for (let b = 1; b < 26; b++) k.box('iron', 0.035, 0.8, 0.035, { x: x + 0.36 + ((step - 0.72) * b) / 26, y: ROAD + 0.38, z });
  }
};

const roundArch = (w: number, h: number, hole: { w: number; h: number }): Shape => {
  const s = new Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(-hole.w / 2, 0);
  s.lineTo(-hole.w / 2, hole.h - hole.w / 2);
  s.absarc(0, hole.h - hole.w / 2, hole.w / 2, Math.PI, 0, true);
  s.lineTo(hole.w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2, h);
  s.lineTo(-w / 2, h);
  s.closePath();
  return s;
};

function tower(k: Kit, x: number, z: number) {
  k.at({ x, z }, () => {
    // Below the road: brick panels between stone corners.
    k.box('brick', 5, ROAD - 1.6, 5, { y: 1.6 });
    for (const a of [-1, 1]) for (const b of [-1, 1]) for (let i = 0; i < 9; i++) k.block('plaster', i % 2 ? 1.05 : 1.35, 0.7, i % 2 ? 1.35 : 1.05, { x: a * 2.1, y: 1.6 + i * 0.71, z: b * 2.1 }, 0.05);
    k.block('plaster', 5.9, 0.5, 5.9, { y: ROAD - 0.3 }, 0.1);
    k.at({ y: ROAD }, () => {
      k.sides(4, () => {
        // An arch for people on foot, through all four sides.
        k.slab('plaster', roundArch(5, 5.2, { w: 2.5, h: 4.2 }), 0.75, { z: 2.5 });
        for (let i = 0; i < 9; i++) {
          const a = (i / 8) * Math.PI;
          k.at({ y: 2.95, z: 2.52, rz: a - Math.PI / 2 }, () => k.block(i % 2 ? 'brick' : 'plaster', 0.42, 0.5, 0.16, { y: 1.27 }, 0.03));
        }
        for (const s of [-1, 1]) for (let i = 0; i < 7; i++) k.block('plaster', i % 2 ? 0.75 : 1, 0.66, 0.14, { x: s * (2.55 - (i % 2 ? 0.375 : 0.5)), y: 0.1 + i * 0.7, z: 2.54 }, 0.03);
        k.block('plaster', 5.7, 0.34, 0.7, { y: 5.2, z: 2.5 }, 0.09);
        // The brick storey with its window and white balcony.
        k.wall('brick', 4.8, 5.6, 0.5, [{ x: 0, y: 0.9, w: 1.35, h: 3.3, top: 'round' }], { y: 5.5, z: 2.4 }, 'glass', 0.35);
        k.frameOf('plaster', { x: 0, y: 6.4, w: 1.35, h: 3.3, top: 'round' }, 0.34, 0.12, { z: 2.4 });
        k.box('white', 0.07, 3.2, 0.07, { y: 6.4, z: 2.12 });
        for (const y of [7.4, 8.3]) k.box('white', 1.35, 0.07, 0.07, { y, z: 2.12 });
        for (const s of [-1, 1]) for (let i = 0; i < 8; i++) k.block('plaster', i % 2 ? 0.55 : 0.85, 0.68, 0.16, { x: s * (2.45 - (i % 2 ? 0.275 : 0.425)), y: 5.55 + i * 0.7, z: 2.42 }, 0.03);
        for (const s of [-0.8, 0, 0.8]) k.block('plaster', 0.24, 0.5, 0.7, { x: s, y: 5.65, z: 2.7 }, 0.06);
        k.block('plaster', 2.7, 0.18, 1.1, { y: 6.12, z: 2.85 }, 0.05);
        for (let i = 0; i < 9; i++) k.lathe('white', [[0.06, 0], [0.05, 0.08], [0.09, 0.28], [0.045, 0.55], [0.07, 0.68]], 8, { x: -1.12 + i * 0.28, y: 6.3, z: 3.28 });
        for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.lathe('white', [[0.06, 0], [0.05, 0.08], [0.09, 0.28], [0.045, 0.55], [0.07, 0.68]], 8, { x: s * 1.2, y: 6.3, z: 2.55 + i * 0.27 });
        k.block('white', 2.7, 0.12, 0.24, { y: 6.98, z: 3.28 }, 0.03);
        // The ledge and the open gallery above it.
        k.block('plaster', 5.4, 0.35, 0.6, { y: 11.1, z: 2.4 }, 0.1);
        for (let i = 0; i < 8; i++) k.block('plaster', 0.3, 0.45, 0.6, { x: -2.45 + i * 0.7, y: 11.45, z: 2.62 }, 0.06);
        k.block('plaster', 6.3, 0.35, 0.9, { y: 11.9, z: 2.7 }, 0.1);
        k.block('plaster', 6, 0.7, 0.2, { y: 12.25, z: 2.85 }, 0.04);
        for (let i = 0; i < 5; i++) {
          const cx = -2.5 + i * 1.25;
          k.lathe('plaster', [[0.24, 0], [0.24, 0.14], [0.15, 0.24], [0.13, 1.9], [0.18, 2], [0.26, 2.2], [0.26, 2.3]], 14, { x: cx, y: 12.95, z: 2.62 });
          if (i < 4) k.slab('plaster', roundArch(1.25, 0.95, { w: 1, h: 0.5 }), 0.34, { x: cx + 0.625, y: 15.25, z: 2.78 });
        }
        k.block('plaster', 6.2, 0.3, 0.7, { y: 16.2, z: 2.65 }, 0.08);
        for (let i = 0; i < 9; i++) k.block('wood', 0.16, 0.2, 0.9, { x: -2.9 + i * 0.725, y: 16.3, z: 3.05 }, 0.02);
      });
      k.box('plaster', 5.6, 0.3, 5.6, { y: 11.9 });
      k.box('plaster', 5.2, 0.2, 5.2, { y: 16.2 });
      // A hipped roof of clay tiles with a spike on top.
      k.sides(4, () => {
        k.sheet('tiles', 10, 6, (u, v) => {
          const half = 3.55 * (1 - v) + 0.12 * v;
          return [(u * 2 - 1) * half, 16.45 + 2.5 * v + 0.35 * v * v, half];
        }, {}, (u, v) => [((u * 2 - 1) * 3.55 * (1 - v)) / 2.6, (v * 4.4) / 2.6]);
        k.sheet('wood', 1, 1, (u, v) => [(u * 2 - 1) * 3.55 * (1 - v), 16.44, 3.55 * (1 - v)].map((n, i) => (i === 0 ? -n : n)) as unknown as readonly [number, number, number]);
      });
      k.lathe('iron', [[0.22, 19.1], [0.24, 19.3], [0.08, 19.45], [0.16, 19.65], [0.05, 19.85], [0.03, 21.4], [0, 21.5]], 12);
    });
  });
}

/** A parked-looking car, 4.4 m long, for scale. */
const car = (k: Kit, x: number, z: number, tint: readonly [number, number, number]) =>
  k.at({ x, y: ROAD + 0.12, z }, () => {
    const soft = (w: number, h: number, d: number, n: number) => smooth(boxCage(w, h, d), n, ([a, b, c]) => [Math.sign(a) * Math.abs(a) ** 0.6 * w ** 0.4 * 0.62, Math.sign(b) * Math.abs(b) ** 0.6 * h ** 0.4 * 0.62, Math.sign(c) * Math.abs(c) ** 0.6 * d ** 0.4 * 0.62]);
    k.add('lamp', soft(4.3, 0.75, 1.75, 3), { y: 0.62 }, { tint });
    k.add('glass', soft(2.3, 0.75, 1.5, 3), { x: -0.2, y: 1.12 });
    for (const a of [-1.35, 1.35]) for (const b of [-0.8, 0.8]) k.lathe('dark', [[0, 0], [0.3, 0], [0.33, 0.05], [0.33, 0.2], [0, 0.2]], 16, { x: a, y: 0.33, z: b - 0.1, rx: Math.PI / 2 });
  });

function bridge(k: Kit) {
  // Sourced: six spans of 46 m, 30 m wide, the deck 1.25 m deep in mid-span and 3 m over the piers.
  const deck = new Shape();
  deck.moveTo(-HALF, ROAD);
  for (let i = 0; i < 6; i++) {
    const left = -HALF + i * SPAN;
    if (i === 0) deck.lineTo(left, ROAD - 3);
    deck.quadraticCurveTo(left + SPAN / 2, ROAD + 0.5, left + SPAN, ROAD - 3);
  }
  deck.lineTo(HALF, ROAD);
  deck.closePath();
  k.slab('concrete', deck, 27, { z: 13.5 }, undefined, 20);
  for (const s of [-1, 1]) {
    // The pavement stands out past the beams on brackets.
    k.box('plaster', HALF * 2, 0.45, 2.4, { y: ROAD - 0.45, z: s * 13.8 });
    k.block('plaster', HALF * 2, 0.3, 0.4, { y: ROAD - 0.6, z: s * 15.1 }, 0.08);
    k.box('paving', HALF * 2, 0.16, 3.6, { y: ROAD, z: s * 12.9 });
    k.block('concrete', HALF * 2, 0.22, 0.3, { y: ROAD, z: s * 11.05 }, 0.04);
    for (const line of [3.6, 7.2]) for (let i = 0; i < 46; i++) k.box('white', 3, 0.02, 0.14, { x: -HALF + 3 + i * 6, y: ROAD + 0.1, z: s * line });
    // Railings stop at the towers.
    const stops = [-HALF, -2 * SPAN - 3, -2 * SPAN + 3, 2 * SPAN - 3, 2 * SPAN + 3, HALF];
    for (let i = 0; i < 6; i += 2) railing(k, stops[i], stops[i + 1], s * 14.8);
    for (let i = 0; i <= 12; i++) if (i % 2) lampPost(k, -HALF + (i * SPAN) / 2, s * 13.7);
  }
  k.box('asphalt', HALF * 2, 0.1, 21.8, { y: ROAD });
  k.block('plaster', HALF * 2, 0.45, 0.8, { y: ROAD }, 0.08);
  for (let i = -2; i <= 2; i++) {
    const x = i * SPAN;
    // A cap on round piles, then the pier.
    for (const px of [-3, 0, 3]) for (let j = 0; j < 9; j++) k.drum('concrete', 0.62, 0.62, 4.4, 16, { x: x + px, y: -4, z: -19 + j * 4.75 });
    k.block('concrete', 9, 1.5, 42, { x, y: 0.2 }, 0.2);
    k.block('concrete', 3, ROAD - 4.3, 26, { x, y: 1.6 }, 0.3);
    for (const s of [-1, 1]) {
      if (Math.abs(i) === 2) {
        tower(k, x, s * TOWER_Z);
        continue;
      }
      // The middle piers carry stepped brick pylons with a lamp.
      k.at({ x, z: s * 16.6 }, () => {
        const tiers: [SurfaceId, number, number, number, number][] = [['plaster', 4.6, 1.2, 3, 1.6], ['brick', 3.8, 4.4, 2.5, 2.8], ['plaster', 4.2, 0.5, 2.9, 7.2], ['brick', 3, 1.5, 2.1, 7.7], ['plaster', 3.4, 0.4, 2.5, 9.2], ['plaster', 1.8, 0.7, 1.5, 9.6]];
        for (const [id, w, h, d, y] of tiers) k.block(id, w, h, d, { y }, 0.07, { shuffle: false });
        k.lathe('lamp', [[0.16, 0], [0.34, 0.2], [0.4, 0.42], [0.34, 0.66], [0.14, 0.8], [0, 0.82]], 18, { y: 10.3 });
      });
    }
  }
}

function bay(k: Kit) {
  for (const s of [-1, 1]) {
    k.box('limestone', 110, ROAD + 5, 34, { x: s * (HALF + 55), y: -5.1 });
    k.box('asphalt', 110, 0.1, 21.8, { x: s * (HALF + 55), y: ROAD });
    for (const z of [-1, 1]) k.box('paving', 110, 0.2, 5.6, { x: s * (HALF + 55), y: ROAD, z: z * 13.8 });
    for (let i = 0; i < 260; i++) boulder(k, s * (HALF + k.rand(-7, 104)), k.rand(-1.6, 0.8), (k.rand() > 0.5 ? 1 : -1) * k.rand(15, 27), k.rand(1.1, 2.9));
  }
  sea(k, 0, 230, (x, z) => {
    const land = Math.max(HALF - 2 - Math.abs(x), Math.abs(z) - 24);
    let pier = 99;
    for (let i = -2; i <= 2; i++) pier = Math.min(pier, Math.max(Math.abs(x - i * SPAN) - 4.5, Math.abs(z) - 21) * 2.6 + 4);
    return Math.min(land, pier);
  });
  const paint = [[0.8, 0.8, 0.8], [0.5, 0.05, 0.04], [0.06, 0.13, 0.3], [0.05, 0.05, 0.06], [0.75, 0.55, 0.1]] as const;
  for (const [x, z, c] of [[-104, 5.4, 0], [-61, 9, 1], [-22, 2, 2], [28, 5.4, 3], [66, 9, 0], [111, 2, 4], [-88, -5.4, 3], [-35, -9, 0], [12, -2, 4], [52, -5.4, 1], [95, -9, 2]]) car(k, x, z, paint[c]);
  for (const [x, z] of [[86, 12.6], [98, 12.4], [40, 12.6], [41, 12.2], [-50, -12.6], [-20, 12.8], [70, 12.9], [72, 13.1]]) person(k, x, ROAD + 0.16, z, k.rand(0, 6));
}

export const stanley: Blueprint = {
  centre: [0, 6, 0], reach: 175, sunFrom: 62, floor: 0, haze: 0.0008, on: 'sea',
  build(k, whole) {
    bridge(k);
    if (whole) bay(k);
  },
};
