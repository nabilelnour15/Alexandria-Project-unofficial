/** Bibliotheca Alexandrina. The circle, height and depth are sourced; the rest follows photographs. */
import { Path, Shape } from 'three';
import { linear, type Kit } from '../engine/kit';
import { boulder, city, palm, person, sea } from '../engine/scenery';
import type { Blueprint } from './types';

// Sourced: a circle 160 m across, 32 m at its highest and 12 m below ground at its lowest.
const R = 80;
const top = (z: number) => 10 - (z / R) * 22;
const WATER = linear('#2f7f86');

/** A curved wall between two angles, drawn from outside. */
const curved = (k: Kit, id: 'library' | 'concrete' | 'graniteGrey' | 'glass' | 'plaster', from: number, to: number, r: number, foot: (a: number) => number, head: (a: number) => number, out: 1 | -1 = 1, lean = 0) => {
  const [n, m] = [Math.max(4, Math.ceil(Math.abs(to - from) * 60)), 6];
  const [w, h] = id === 'library' ? [96, 36] : [6, 6];
  k.sheet(id, n, m, (u, v) => {
    const a = out > 0 ? to + (from - to) * u : from + (to - from) * u;
    const [y0, y1] = [foot(a), head(a)];
    const y = y0 + (y1 - y0) * v;
    const q = r - lean * Math.max(0, y);
    return [Math.cos(a) * q, y, Math.sin(a) * q];
  }, {}, (u, v) => {
    const a = out > 0 ? to + (from - to) * u : from + (to - from) * u;
    const y = foot(a) + (head(a) - foot(a)) * v;
    return [(-a * r * out) / w, (y + 0.4) / h];
  });
};

function wall(k: Kit) {
  const [a0, a1] = [Math.PI * 1.03, Math.PI * 1.97];
  const head = (a: number) => top(Math.sin(a) * R) + 1.6;
  // The granite wall lifts off the ground towards one end, over a walk with round columns.
  const lift = (a: number) => {
    const t = Math.min(1, Math.max(0, (a - Math.PI * 1.46) / (Math.PI * 0.3)));
    return -0.3 + 5.6 * t * t * (3 - 2 * t);
  };
  curved(k, 'library', a0, a1, R + 3, lift, head);
  curved(k, 'concrete', a0, a1, R, () => -13, head, -1);
  // Its top and its lifted lower edge show how thick it is.
  const cap = (at: (a: number) => number, up: boolean) =>
    k.sheet('graniteGrey', 150, 1, (u, v) => {
      const a = up ? a0 + (a1 - a0) * u : a1 + (a0 - a1) * u;
      const r = up ? R + 3 - 3 * v : R + 3 - 3 * v;
      return [Math.cos(a) * r, at(a), Math.sin(a) * r];
    });
  cap(head, false);
  cap(lift, true);
  curved(k, 'glass', Math.PI * 1.48, a1, R + 0.6, () => -0.3, (a) => lift(a) + 0.2);
  for (let i = 0; i < 17; i++) {
    const a = Math.PI * (1.6 + i * 0.022);
    k.drum('concrete', 0.42, 0.42, lift(a) + 0.4, 20, { x: Math.cos(a) * (R + 1.9), y: -0.3, z: Math.sin(a) * (R + 1.9) });
  }
  // Ends of the granite, and the plain wall on the side facing the sea.
  for (const a of [a0, a1]) k.at({ x: Math.cos(a) * (R + 1.5), z: Math.sin(a) * (R + 1.5), ry: -a + Math.PI / 2 }, () => k.box('graniteGrey', 0.5, head(a) + 13, 3.05, { y: -13 }));
  const low = (a: number) => top(Math.sin(a) * R) + 0.7;
  curved(k, 'plaster', -Math.PI * 0.03, Math.PI * 1.03, R + 1, () => -13, low);
  k.sheet('plaster', 120, 1, (u, v) => {
    const a = Math.PI * 1.03 - Math.PI * 1.06 * u;
    const r = R + 1 - 1.6 * v;
    return [Math.cos(a) * r, low(a), Math.sin(a) * r];
  });
}

function roof(k: Kit) {
  const tilt = Math.atan2(22, R);
  k.at({ y: 10, rx: tilt }, () => {
    k.drum('aluminium', 1, 1, 0.4, 96, { y: -0.4, s: [R - 0.2, 1, (R - 0.2) / Math.cos(tilt)] });
    const [w, d] = [9.6, 8.4];
    for (let zi = -9; zi <= 9; zi++) {
      for (let xi = -8; xi <= 8; xi++) {
        const [x, z] = [xi * w, zi * d];
        if (Math.hypot(Math.abs(x) + w / 2, (Math.abs(z) + d / 2) * Math.cos(tilt)) > R - 1.2) continue;
        k.at({ x, z }, () => {
          // A metal frame, a flat glass strip, and an "eyelid" that turns its window away from the sun.
          for (const s of [-1, 1]) k.block('aluminium', 0.55, 0.5, d - 0.25, { x: s * (w / 2 - 0.4) }, 0.08);
          k.block('aluminium', w - 0.25, 0.5, 0.55, { z: -d / 2 + 0.4 }, 0.08);
          k.box('aluminium', w - 1.3, 0.12, d - 1.2, { z: 0.1 });
          const half = w / 2 - 1.1;
          k.sheet('aluminium', 12, 5, (u, v) => {
            const s = u * 2 - 1;
            const rise = 1.75 * Math.sqrt(Math.max(0, 1 - s ** 4));
            return [s * half, 0.14 + rise * (1 - v) ** 0.8, 2.6 - v * 5.4];
          });
          k.sheet('glass', 12, 1, (u, v) => {
            const s = u * 2 - 1;
            return [s * half * 0.97, 0.14 + 1.62 * v * Math.sqrt(Math.max(0, 1 - s ** 4)), 2.5];
          });
          k.coil('aluminium', (t) => {
            const s = t * 2 - 1;
            return [s * half, 0.16 + 1.75 * Math.sqrt(Math.max(0, 1 - s ** 4))];
          }, () => 0.09, 16, { z: 2.6 }, 6);
          for (const s of [-0.5, 0, 0.5]) k.box('aluminium', 0.07, 1.55, 0.08, { x: s * half, y: 0.14, z: 2.54 });
          k.box('glassPale', w - 1.6, 0.06, 1, { z: d / 2 - 0.75, y: 0.16 });
        });
      }
    }
  });
}

function site(k: Kit) {
  // Land on one side, the seafront road and the sea on the other.
  const land = new Shape();
  land.moveTo(-7000, -170);
  land.lineTo(7000, -170);
  land.lineTo(7000, 7000);
  land.lineTo(-7000, 7000);
  land.closePath();
  const hole = new Path();
  hole.absarc(0, 0, R + 6, 0, Math.PI * 2, true);
  land.holes.push(hole);
  k.slab('paving', land, 1.4, { rx: -Math.PI / 2, y: -0.02 }, undefined, 96);
  k.box('asphalt', 1600, 0.06, 24, { z: 142, y: -0.02 });
  for (let i = 0; i < 90; i++) for (const z of [136, 148]) k.box('white', 4, 0.02, 0.18, { x: -400 + i * 9, y: 0.05, z });
  k.block('limestonePale', 1600, 1.1, 0.9, { z: 168.5, y: -0.05 }, 0.1);
  for (let i = 0; i < 260; i++) boulder(k, k.rand(-330, 330), k.rand(-4, -2.4), k.rand(170, 182), k.rand(1.2, 3));
  k.at({ z: 400 }, () => sea(k, -3.4, 420, (_, z) => z + 224));
  for (const [x, z, w, d] of [[-126, 60, 50, 90], [126, 60, 50, 90], [-140, -70, 60, 90], [150, -90, 50, 60]]) {
    k.block('limestonePale', w + 1, 0.4, d + 1, { x, z }, 0.08);
    k.box('grass', w, 0.12, d, { x, z, y: 0.36 });
    for (let i = 0; i < 6; i++) palm(k, x + k.rand(-w, w) * 0.42, 0.4, z + k.rand(-d, d) * 0.42, k.rand(7, 10));
  }
  city(k, 480, 1000, (x, z) => z < 90 || (z < 118 && Math.abs(x) > 480));
  k.lathe('concrete', [[R + 6, -14], [R + 6, 0], [R + 6.6, 0], [R + 6.6, 0.55], [R + 5.9, 0.55]], 128);
  // The bank faces inwards, towards the pool.
  k.sheet('plaster', 128, 2, (u, v) => {
    const a = u * Math.PI * 2;
    return [Math.cos(a) * (R + 5.95), -13.6 + v * 14, Math.sin(a) * (R + 5.95)];
  });
  // Under the lifted wall people walk on a paved ring; on the low side there is water.
  const walk = new Shape();
  walk.absarc(0, 0, R + 6.2, Math.PI * 0.04, Math.PI * 0.96, false);
  walk.absarc(0, 0, R, Math.PI * 0.96, Math.PI * 0.04, true);
  walk.closePath();
  k.slab('paving', walk, 0.5, { rx: -Math.PI / 2, y: -0.02 }, undefined, 60);
  k.drum('sea', R + 5.9, R + 5.9, 0.4, 96, { y: -11.6 }, { tint: WATER });
  // The footbridge from the university side.
  k.at({ x: Math.cos(Math.PI * 1.82) * 100, z: Math.sin(Math.PI * 1.82) * 100, ry: -Math.PI * 1.82 }, () => {
    k.block('plaster', 46, 0.5, 4, { x: -1, y: 5.8 }, 0.1);
    for (const s of [-1, 1]) {
      k.box('glassPale', 46, 1.1, 0.06, { x: -1, y: 6.4, z: s * 1.9 });
      k.box('iron', 46, 0.08, 0.1, { x: -1, y: 7.5, z: s * 1.9 });
    }
    for (const x of [2, 18]) k.drum('concrete', 0.45, 0.45, 5.8, 20, { x });
    for (let s = 0; s < 34; s++) k.block('paving', 0.42, 0.18, 4, { x: 22.2 + s * 0.38, y: 5.95 - s * 0.178 }, 0.03);
  });
  for (let i = 0; i < 16; i++) {
    const a = Math.PI * (0.1 + i * 0.053);
    palm(k, Math.cos(a) * 97, 0, Math.sin(a) * 97, k.rand(6.5, 9.5));
  }
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (1.12 + i * 0.075);
    k.block('limestonePale', 6, 0.45, 2, { x: Math.cos(a) * 104, z: Math.sin(a) * 104, ry: -a + Math.PI / 2 }, 0.08);
  }
  for (const [x, z] of [[6, -94], [8, -95], [-20, -92], [92, 40], [30, 90], [31.5, 91], [-8, -99], [20, -97], [44, -84], [-45, -88], [-60, 74]]) person(k, x, 0, z, k.rand(0, 6));
}

export const library: Blueprint = {
  centre: [0, 6, 0], reach: 118, sunFrom: 128, floor: -12, haze: 0.0009, on: 'land',
  build(k, whole) {
    wall(k);
    roof(k);
    if (whole) site(k);
  },
};
