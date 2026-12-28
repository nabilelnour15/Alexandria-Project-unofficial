/** The Roman theatre at Kom el-Dikka. The width and the 13 rows are sourced; heights follow photographs. */
import { Shape } from 'three';
import type { Kit } from '../engine/kit';
import type { SurfaceId } from '../engine/materials';
import { boulder, city, ground, person } from '../engine/scenery';
import type { Blueprint } from './types';

const START = (-22 * Math.PI) / 180;
const SWEEP = (224 * Math.PI) / 180;
const INNER = 5.2;
const DEEP = 0.72;

/** A curved block between two distances and two angles, its front edge a little rounded. */
const wedge = (k: Kit, id: SurfaceId, r0: number, r1: number, a0: number, a1: number, y: number, h: number, bevel: number, tint: number, tip = 0) => {
  const s = new Shape();
  s.absarc(0, 0, r1, a0, a1, false);
  s.absarc(0, 0, r0, a1, a0, true);
  s.closePath();
  k.slab(id, s, h, { y: y + h, rx: -Math.PI / 2 + tip, rz: tip * 0.4 }, { tint, shuffle: true }, 3, bevel);
};

const column = (k: Kit, id: SurfaceId, x: number, y: number, z: number, h: number, r: number, capital: boolean) =>
  k.at({ x, y, z, rx: k.rand(-0.012, 0.012), rz: k.rand(-0.012, 0.012) }, () => {
    k.block('marble', r * 3, r * 0.6, r * 3, {}, 0.03);
    k.lathe('marble', [[r * 1.42, r * 0.6], [r * 1.48, r * 0.8], [r * 1.36, r], [r * 1.18, r * 1.1], [r * 1.24, r * 1.3], [r, r * 1.45]], 28);
    k.lathe(id, [[r, r * 1.45], [r * 0.97, h * 0.5], [r * 0.87, h], [0, h]], 28);
    if (!capital) return;
    k.lathe('marble', [[r * 0.9, h], [r * 1.02, h + r * 0.15], [r * 0.95, h + r * 0.4], [r * 1.1, h + r * 1.3], [r * 1.5, h + r * 1.9], [0, h + r * 1.9]], 24);
    k.sides(8, () => k.sheet('marble', 6, 8, (u, v) => {
      const c = Math.max(0, v - 0.6) / 0.4;
      return [(u - 0.5) * r * 0.8 * (1 - v ** 6), h + r * (0.3 + v * 1.25 - c * c * 0.2), r * (1.02 + 0.2 * v + c * c * 0.35)];
    }));
    k.block('marble', r * 2.9, r * 0.45, r * 2.9, { y: h + r * 1.9 }, 0.03);
  });

function seats(k: Kit) {
  // Sourced: 13 rows in a horseshoe about 33 m across.
  for (let row = 0; row < 13; row++) {
    const r = INNER + row * DEEP;
    const y = row * 0.42;
    const n = Math.round((SWEEP * r) / 1.25);
    for (let i = 0; i < n; i++) {
      const [a0, a1] = [START + (SWEEP * i) / n, START + (SWEEP * (i + 1)) / n];
      // Two flights of steps cut the rows.
      const middle = (a0 + a1) / 2;
      const steps = [0.28, 0.72].some((f) => Math.abs(middle - (START + SWEEP * f)) * r < 0.65);
      const gap = 0.012 / r;
      const lost = row > 9 && k.rand() < 0.07;
      if (lost) continue;
      const tone = k.rand(0.86, 1.06);
      const settle = k.rand(-0.018, 0.018);
      if (steps) {
        for (const [d, h] of [[0, 0.24], [0.36, 0.45]]) wedge(k, 'marble', r + d, r + d + 0.37, a0 + gap, a1 - gap, y - 0.03, h, 0.02, tone * 0.94);
      } else {
        // An overhanging seat on a set-back riser.
        wedge(k, 'marble', r + 0.07, r + DEEP, a0 + gap, a1 - gap, y - 0.03, 0.31, 0.015, tone * 0.88);
        wedge(k, 'marble', r - 0.02 + settle, r + DEEP + settle, a0 + gap, a1 - gap, y + 0.28 + settle * 0.4, 0.17, 0.035, tone);
      }
    }
    wedge(k, 'limestone', r + 0.12, r + DEEP + 0.05, START + 0.004, START + SWEEP - 0.004, -0.4, y + 0.42, 0, 0.8);
  }
  // The rough wall round the back, uneven along its top.
  const back = INNER + 13 * DEEP;
  const parts = 46;
  for (let i = 0; i < parts; i++) {
    const [a0, a1] = [START + (SWEEP * i) / parts, START + (SWEEP * (i + 1)) / parts];
    wedge(k, 'limestone', back, 16.5, a0, a1 + 0.002, -0.4, 6.1 + Math.sin(i * 1.7) * 0.16 + k.rand(0, 0.35), 0.03, k.rand(0.9, 1.04));
  }
  // Orchestra: stone paving in rings, with a mosaic in the middle.
  for (let ring = 0; ring < 5; ring++) {
    const [r0, r1] = [1.35 + ring * 0.77, 1.35 + (ring + 1) * 0.77 - 0.015];
    const n = Math.round((Math.PI * 2 * r1) / 1.05);
    for (let i = 0; i < n; i++) wedge(k, 'marble', r0, r1, (i / n) * Math.PI * 2 + 0.006, ((i + 1) / n) * Math.PI * 2 - 0.006, -0.1, 0.2 + k.rand(-0.008, 0.008), 0.012, k.rand(0.8, 1.02));
  }
  const tones = [[0.95, 0.9, 0.8], [0.5, 0.28, 0.2], [0.32, 0.33, 0.32]] as const;
  for (let ring = 0; ring < 9; ring++) {
    const n = Math.max(6, ring * 9);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const which = ring === 8 || ring === 5 ? 1 : ring === 6 || ring === 2 ? 2 : (i + ring) % 6 === 0 ? 1 : 0;
      k.box('white', 0.135, 0.11, 0.125, { x: Math.cos(a) * ring * 0.148, z: Math.sin(a) * ring * 0.148, ry: -a }, { tint: tones[which] });
    }
  }
}

function build(k: Kit, whole: boolean) {
  seats(k);
  // Columns still standing above the back rows.
  for (const [deg, h, capital] of [[56, 2.6, 0], [66, 3.6, 0], [74, 4.4, 1], [81, 4.4, 1], [100, 3, 0], [112, 3.8, 1], [124, 1.6, 0], [134, 2.4, 0]]) {
    const a = (deg * Math.PI) / 180;
    column(k, deg % 3 ? 'marble' : 'graniteGrey', Math.cos(a) * 15.5, 6, -Math.sin(a) * 15.5, h, 0.29, !!capital);
  }
  // Wing walls of rough limestone at each end of the horseshoe.
  for (const side of [-1, 1]) {
    for (let row = 0; row < 9; row++) {
      for (let i = 0; i < 7; i++) {
        if (row > 5 && k.rand() < (row - 5) * 0.2) continue;
        k.block('limestone', 0.82, 0.48, 1.5, { x: side * (9.6 + i * 0.83 + (row % 2) * 0.3), y: row * 0.485 - 0.05, z: 7 + k.rand(-0.05, 0.05) }, 0.05, { tint: k.rand(0.82, 1.08) });
      }
    }
    k.at({ x: side * 3.4, z: 8.2 }, () => {
      k.block('marble', 1.6, 0.3, 1.6, {}, 0.05);
      k.block('marble', 1.15, 1.5, 1.15, { y: 0.3 }, 0.03);
      k.block('marble', 1.35, 0.14, 1.35, { y: 1.8 }, 0.04);
      k.block('marble', 1.6, 0.2, 1.6, { y: 1.94 }, 0.05);
    });
  }
  k.block('limestone', 1.7, 0.5, 1.7, { x: 8.4, z: 10.5, y: -0.05 }, 0.08);
  column(k, 'graniteGrey', 8.4, 0.45, 10.5, 5.2, 0.46, false);
  column(k, 'graniteGrey', -8.4, -0.05, 11, 1.7, 0.42, false);
  if (!whole) return;
  ground(k, 'gravel', 36, 4000, -0.02, 0.12);
  city(k, 105, 360);
  // The bank of earth the theatre was dug out of.
  k.sheet('gravel', 80, 12, (u, v) => {
    const a = START - 0.1 + (SWEEP + 0.2) * u;
    const r = 34 - 17.6 * v;
    const h = 5.4 * Math.sin((v * Math.PI) / 2) ** 1.4 + 0.5 * Math.sin(u * 31 + v * 5) * Math.sin(v * Math.PI);
    return [Math.cos(a) * r, h - 0.2, -Math.sin(a) * r];
  });
  // Low walls and fallen pieces in front, where people walk in.
  for (let i = 0; i < 30; i++) k.block('limestone', k.rand(0.7, 1.2), k.rand(0.4, 0.7), 0.7, { x: -15 + i * 1.02 + (i > 13 ? 4 : 0), z: 17 + Math.sin(i) * 0.12, y: -0.08 }, 0.07, { tint: k.rand(0.82, 1.06) });
  for (const [x, z, r, l] of [[-12, 13, 0.32, 3], [-14, 14.6, 0.3, 2.2], [13.5, 13.4, 0.34, 2.8]]) k.lathe(x > 0 ? 'graniteGrey' : 'marble', [[0, 0], [r, 0.02], [r * 0.92, l], [0, l]], 24, { x, z, y: r * 0.9, rz: Math.PI / 2, ry: z });
  for (let i = 0; i < 26; i++) boulder(k, k.rand(-24, 24), 0, k.rand(13, 26), k.rand(0.15, 0.5));
  for (const [x, y, z] of [[0.6, 0.12, 0.4], [-0.6, 0.12, 1.4], [1.2, 0, 11], [-7.4, 2.95, -6.1], [6.2, 1.7, -5.1]]) person(k, x, y, z, k.rand(0, 6));
}

export const theatre: Blueprint = { centre: [0, 3, 0], reach: 34, sunFrom: 58, floor: 0, haze: 0.0018, on: 'land', build };
