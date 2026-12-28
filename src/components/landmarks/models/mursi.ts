/** Abu al-Abbas al-Mursi Mosque. Plan, heights and the number of domes are sourced; the ornament follows photographs. */
import { Shape } from 'three';
import { acrossFlats, type Kit, type Opening } from '../engine/kit';
import type { SurfaceId } from '../engine/materials';
import { city, ground, palm, person } from '../engine/scenery';
import type { Blueprint } from './types';

const SIDE = 22;
const FLAT = SIDE / 2 / Math.tan(Math.PI / 8);
const WALL = 21.6;
const STONE: SurfaceId = 'ashlarPale';

/** Rows of small hollowed niches stepping outwards ("muqarnas"), facing +z. */
const muqarnas = (k: Kit, w: number, y: number, z: number, rows: number, cell: number, out = 0.26, tall = cell * 1.05) => {
  for (let r = 0; r < rows; r++) {
    const n = Math.max(1, Math.round((w + r * out) / cell) + (r % 2));
    const step = (w + r * out * 1.2) / n;
    const s = new Shape();
    s.moveTo(-step / 2, tall);
    s.lineTo(-step / 2, tall * 0.34);
    s.lineTo(-step * 0.42, 0);
    s.quadraticCurveTo(-step * 0.4, tall * 0.52, 0, tall * 0.84);
    s.quadraticCurveTo(step * 0.4, tall * 0.52, step * 0.42, 0);
    s.lineTo(step / 2, tall * 0.34);
    s.lineTo(step / 2, tall);
    s.closePath();
    for (let i = 0; i < n; i++) k.slab(STONE, s, out + 0.16, { x: -w / 2 - r * out * 0.6 + step * (i + 0.5), y: y + r * tall, z: z + (r + 1) * out }, undefined, 3);
    k.box(STONE, w + r * out * 1.2, tall, 0.1, { y: y + r * tall, z: z + r * out - 0.04 });
  }
  k.block(STONE, w + rows * out * 1.3, 0.24, rows * out + 0.36, { y: y + rows * tall, z: z + (rows * out) / 2 }, 0.05);
};

/** The leaf-shaped cresting along the tops of walls. */
const cresting = (k: Kit, w: number, y: number, z: number, h = 1.4, step = h * 0.92) => {
  const s = new Shape();
  const u = h / 1.4;
  s.moveTo(-0.3 * u, 0);
  s.lineTo(0.3 * u, 0);
  s.lineTo(0.2 * u, 0.28 * u);
  s.quadraticCurveTo(0.62 * u, 0.3 * u, 0.6 * u, 0.66 * u);
  s.quadraticCurveTo(0.5 * u, 0.86 * u, 0.24 * u, 0.74 * u);
  s.quadraticCurveTo(0.36 * u, 1.05 * u, 0, 1.4 * u);
  s.quadraticCurveTo(-0.36 * u, 1.05 * u, -0.24 * u, 0.74 * u);
  s.quadraticCurveTo(-0.5 * u, 0.86 * u, -0.6 * u, 0.66 * u);
  s.quadraticCurveTo(-0.62 * u, 0.3 * u, -0.2 * u, 0.28 * u);
  s.closePath();
  const n = Math.max(1, Math.round(w / step));
  k.block(STONE, w, 0.3, 0.55, { y, z }, 0.05);
  for (let i = 0; i < n; i++) k.slab(STONE, s, 0.34, { x: -w / 2 + ((i + 0.5) * w) / n, y: y + 0.28, z: z + 0.17 }, undefined, 4, 0.05);
};

/** A slim column with a twist cut into it. */
const twisted = (k: Kit, x: number, y: number, z: number, h: number, r = 0.15) => {
  k.sheet('ashlarPale', 20, Math.round(h * 7), (u, v) => {
    const a = -u * Math.PI * 2;
    const q = r * (1 + 0.17 * Math.sin(a * 4 + v * h * 5));
    return [Math.cos(a) * q, 0.4 + v * (h - 0.8), Math.sin(a) * q];
  }, { x, y, z });
  k.lathe('ashlarPale', [[r * 1.6, 0], [r * 1.6, 0.15], [r * 1.1, 0.24], [r * 1.3, 0.32], [r, 0.42]], 16, { x, y, z });
  k.lathe('ashlarPale', [[r, h - 0.42], [r * 1.15, h - 0.3], [r * 1.7, h - 0.1], [r * 1.7, h], [0, h]], 16, { x, y, z });
};

/** Openwork across a window. */
const lattice = (k: Kit, o: Opening, z: number) => {
  const n = Math.max(2, Math.round(o.w / 0.36));
  for (let i = 1; i < n; i++) k.box('white', 0.06, o.h * 0.98, 0.07, { x: o.x - o.w / 2 + (o.w * i) / n, y: o.y, z });
  const m = Math.round(o.h / 0.42);
  for (let j = 1; j < m; j++) k.box('white', o.w, 0.06, 0.07, { x: o.x, y: o.y + (o.h * j) / m, z });
};

/** Interlocking red and cream stones over an opening. */
const lintel = (k: Kit, x: number, y: number, z: number, w: number) => {
  const n = 9;
  for (let i = 0; i < n; i++) k.block(i % 2 ? 'redStone' : 'limestonePale', w / n - 0.015, 0.62 + (i === (n - 1) / 2 ? 0.14 : 0), 0.18, { x: x - w / 2 + ((i + 0.5) * w) / n, y, z, rz: ((n - 1) / 2 - i) * 0.035 }, 0.025);
};

/** A carved dome with its windowed drum and finial, standing on `y`. */
const dome = (k: Kit, r: number, x: number, y: number, z: number) =>
  k.at({ x, y, z }, () => {
    const drum = r * 0.62;
    const windows = 16;
    k.lathe(STONE, [[r * 1.1, 0], [r * 1.1, r * 0.05], [r * 1.03, r * 0.09], [r * 0.99, r * 0.1], [r * 0.99, drum]], 64);
    for (let i = 0; i < windows; i++) {
      k.at({ ry: (i / windows) * Math.PI * 2 }, () => {
        const o: Opening = { x: 0, y: r * 0.15, w: r * 0.17, h: r * 0.38, top: 'pointed' };
        if (i % 2 === 0) {
          k.box('dark', o.w, o.h * 0.75, 0.1, { y: o.y, z: r * 0.965 });
          k.frameOf(STONE, o, r * 0.045, 0.09, { z: r * 0.985 });
        } else {
          k.frameOf('redStone', o, r * 0.035, 0.05, { z: r * 0.985 });
        }
      });
    }
    // A band of carved lettering stands as a raised strip.
    k.lathe('carved', [[r * 1.0, drum * 0.99], [r * 1.05, drum * 1.02], [r * 1.05, drum * 1.2], [r * 1.0, drum * 1.23]], 72, {}, 14);
    const profile: [number, number][] = [];
    for (let i = 0; i <= 26; i++) {
      const t = i / 26;
      const a = t * Math.PI * 0.5;
      // Slightly swelling low down, drawn up to a point.
      profile.push([r * (Math.cos(a) ** 0.86) * (1 + 0.045 * Math.sin(t * Math.PI)), drum * 1.23 + r * (1.02 * Math.sin(a) + 0.3 * t ** 4)]);
    }
    k.lathe('carved', profile, 84, {}, 7);
    const top = drum * 1.23 + r * 1.32;
    const f = Math.max(0.6, r * 0.16);
    k.lathe('bronze', [[f * 0.5, -0.1], [f * 0.16, f * 0.3], [f * 0.45, f * 0.75], [f * 0.45, f * 0.95], [f * 0.12, f * 1.3], [f * 0.33, f * 1.62], [f * 0.33, f * 1.76], [f * 0.09, f * 2], [f * 0.2, f * 2.25], [f * 0.05, f * 2.5], [f * 0.04, f * 2.9], [0, f * 2.92]], 18, { y: top });
    k.coil('bronze', (t) => {
      const a = -2.2 + t * 4.4 - Math.PI / 2;
      return [Math.cos(a) * f * 0.4, f * 3.3 + Math.sin(a) * f * 0.4];
    }, (t) => 0.02 + f * 0.09 * Math.sin(t * Math.PI), 24, { y: top });
  });

function walls(k: Kit) {
  // Sourced: eight sides of 22 m.
  k.sides(8, (i) => {
    if (i === 0) {
      k.box(STONE, SIDE, WALL, 1, { z: FLAT - 0.5 });
    } else {
      const niches: Opening[] = [-7, 0, 7].map((x) => ({ x, y: 1.7, w: 4, h: 14.6, top: 'keel' }));
      const windows: Opening[] = niches.flatMap(({ x }) => [
        { x, y: 2.6, w: 1.9, h: 3.4, top: 'flat' },
        { x: x - 0.8, y: 8.4, w: 1.05, h: 3.4, top: 'round' }, { x: x + 0.8, y: 8.4, w: 1.05, h: 3.4, top: 'round' },
        { x, y: 12.3, w: 1.1, h: 1.1, top: 'round' },
      ]);
      k.wall(STONE, SIDE, WALL, 0.85, niches, { z: FLAT }, null);
      k.wall(STONE, SIDE, WALL, 0.6, windows, { z: FLAT - 0.85 }, 'glass', 0.45);
      for (const o of niches) {
        k.frameOf('redStone', o, 0.26, 0.05, { z: FLAT });
        k.frameOf(STONE, { ...o, w: o.w + 0.52, h: o.h + 0.33 }, 0.2, 0.12, { z: FLAT });
        for (const s of [-1, 1]) twisted(k, o.x + s * (o.w / 2 - 0.2), 1.7, FLAT - 0.2, 11.2);
        lintel(k, o.x, 6.15, FLAT - 0.8, 2.9);
        k.at({ x: o.x }, () => muqarnas(k, 2.9, 7.0, FLAT - 0.86, 1, 0.55, 0.22, 0.6));
      }
      for (const o of windows) lattice(k, o, FLAT - 1.05);
    }
    k.block('limestonePale', SIDE + 0.5, 1.3, 1.2, { z: FLAT - 0.2 }, 0.15);
    // Red band with pale roundels, then the hollowed cornice and its cresting.
    k.box('redStone', SIDE, 1.05, 0.1, { y: 17.3, z: FLAT + 0.03 });
    for (const y of [17.15, 18.35]) k.block(STONE, SIDE + 0.1, 0.16, 0.26, { y, z: FLAT + 0.06 }, 0.04);
    for (let r = 0; r < 13; r++) k.lathe('limestonePale', [[0.4, 0], [0.4, 0.09], [0.3, 0.12], [0.28, 0.05], [0, 0.09]], 20, { x: -SIDE / 2 + 0.85 + r * 1.69, y: 17.83, z: FLAT + 0.07, rx: Math.PI / 2 });
    muqarnas(k, SIDE - 0.2, 18.6, FLAT - 0.02, 3, 0.95);
    cresting(k, SIDE + 0.5, WALL + 0.05, FLAT + 0.45);
  });
  k.drum('paving', acrossFlats(FLAT * 2 - 1, 8), acrossFlats(FLAT * 2 - 1, 8), 0.4, 8, { y: WALL - 0.6, ry: Math.PI / 8 });
}

function portal(k: Kit) {
  const z = FLAT + 3.5;
  const recess: Opening = { x: 0, y: 1.2, w: 6.4, h: 18.4, top: 'keel' };
  k.wall(STONE, 15.4, 24, 2.6, [recess], { z }, null);
  for (const s of [-1, 1]) {
    k.box(STONE, 0.8, 24, 3.6, { x: s * 7.3, z: z - 2.4 });
    k.at({ x: s * 5.4, z }, () => {
      for (const y of [4, 11]) {
        k.frameOf('redStone', { x: 0, y, w: 1.7, h: 5.2, top: 'keel' }, 0.24, 0.07);
        k.box('carved', 1.6, 3.9, 0.06, { y, z: 0.01 });
      }
    });
    twisted(k, s * 3.0, 1.2, z - 0.3, 14, 0.2);
    twisted(k, s * 7.45, 1.2, z + 0.1, 21, 0.2);
  }
  k.frameOf('redStone', recess, 0.4, 0.07, { z });
  k.frameOf(STONE, { ...recess, w: 7.2, h: 18.9 }, 0.32, 0.18, { z });
  // Inside the recess: door, lintel, a three-lobed screen window and a hollowed hood.
  const door: Opening = { x: 0, y: 1.2, w: 2.7, h: 5.2, top: 'flat' };
  const high: Opening[] = [-1.5, 0, 1.5].map((x) => ({ x, y: 9.4 + (x ? 0 : 0.7), w: 1.1, h: 3, top: 'round' as const }));
  k.wall(STONE, 6.8, 19, 0.7, [door, ...high], { y: 0.6, z: z - 2.2 }, 'glass', 0.5);
  k.at({ y: 0.6 }, () => {
    high.forEach((o) => {
      lattice(k, o, z - 2.55);
      k.frameOf('redStone', o, 0.16, 0.07, { z: z - 2.2 });
    });
    lintel(k, 0, 6.6, z - 2.12, 4.6);
    k.at({ y: 7.5 }, () => muqarnas(k, 5.6, 0, z - 2.22, 2, 0.62, 0.22, 0.55));
    k.at({ y: 14 }, () => muqarnas(k, 4.6, 0, z - 2.22, 3, 0.62, 0.4, 0.75));
    k.at({ y: 1.2, z: z - 2.5 }, () => {
      k.box('wood', 2.6, 5.1, 0.14);
      k.box('dark', 0.05, 5.1, 0.17);
      for (const s of [-0.66, 0.66]) for (const y of [0.4, 2, 3.6]) {
        k.block('wood', 1.02, 1.25, 0.12, { x: s, y, z: 0.08 }, 0.05);
        for (const [a, b] of [[-0.3, 0.3], [0.3, 0.3], [-0.3, 0.95], [0.3, 0.95], [0, 0.62]]) k.lathe('bronze', [[0.11, 0], [0.08, 0.06], [0, 0.08]], 10, { x: s + a, y: y + b, z: 0.14, rx: Math.PI / 2 });
      }
    });
  });
  k.box('redStone', 15.4, 1.05, 0.1, { y: 20.4, z: z + 0.03 });
  for (let r = 0; r < 9; r++) k.lathe('limestonePale', [[0.4, 0], [0.4, 0.09], [0.3, 0.12], [0.28, 0.05], [0, 0.09]], 20, { x: -6.8 + r * 1.7, y: 20.93, z: z + 0.07, rx: Math.PI / 2 });
  muqarnas(k, 15.4, 21.7, z - 0.02, 3, 0.95);
  cresting(k, 16.6, 25, z + 0.4, 1.6);
  for (const s of [-1, 1]) k.at({ x: s * 7.7, z: z - 1.7, ry: (s * Math.PI) / 2 }, () => cresting(k, 4, 25, 0.4, 1.6));
  k.box(STONE, 15.4, 1.1, 4, { y: 24, z: z - 1.9 });
  // Steps up to the door.
  for (let s = 0; s < 6; s++) k.block('marble', 11.5 - s * 0.35, 0.2, 5 - s * 0.62, { y: s * 0.2, z: z + 1.8 - s * 0.31 }, 0.035);
  k.block('marble', 7, 0.7, 3.2, { y: 0.5, z: z - 1.3 }, 0.03);
}

/** Railing panels round a balcony. */
const balcony = (k: Kit, r: number, y: number, sides: number) => {
  const w = 2 * r * Math.tan(Math.PI / sides);
  for (let row = 0; row < 3; row++) {
    const at = r - 0.95 + row * 0.32;
    k.sides(sides, () => k.at({ y: y - 1.75 + row * 0.55 }, () => muqarnas(k, 2 * at * Math.tan(Math.PI / sides) * 0.98, 0, at - 0.24, 1, 0.5, 0.3, 0.5)));
  }
  k.drum(STONE, acrossFlats(r * 2, sides), acrossFlats(r * 2, sides), 0.24, sides, { y: y - 0.05, ry: Math.PI / sides });
  k.sides(sides, () => {
    const n = Math.max(3, Math.round(w / 0.34));
    for (let i = 1; i < n; i++) k.box('white', 0.09, 0.8, 0.09, { x: -w / 2 + (w * i) / n, y: y + 0.2, z: r - 0.14 });
    k.block(STONE, w, 0.14, 0.2, { y: y + 0.98, z: r - 0.14 }, 0.03);
    k.block(STONE, w, 0.14, 0.2, { y: y + 0.17, z: r - 0.14 }, 0.03);
    k.at({ ry: Math.PI / sides }, () => {
      const c = acrossFlats(r * 2, sides) - 0.18;
      k.block(STONE, 0.24, 1.2, 0.24, { y: y + 0.17, z: c }, 0.03);
      k.lathe(STONE, [[0.12, 0], [0.17, 0.12], [0.1, 0.26], [0, 0.32]], 10, { y: y + 1.35, z: c });
    });
  });
};

function minaret(k: Kit) {
  // Sourced: about 73 m, narrowing in stages from a square foot to a round top.
  const stage = (w: number, from: number, h: number, openings: readonly Opening[], ribs: boolean) =>
    k.sides(4, () => {
      k.wall(STONE, w, h, 0.6, openings, { y: from, z: w / 2 }, 'dark', 0.45);
      for (const o of openings) {
        k.frameOf('redStone', o, 0.2, 0.06, { y: from, z: w / 2 });
        k.frameOf(STONE, { ...o, w: o.w + 0.4, h: o.h + 0.25 }, 0.16, 0.12, { y: from, z: w / 2 });
      }
      if (ribs) for (const s of [-1, 1]) twisted(k, s * (w / 2 - 0.12), from, w / 2 - 0.12, h, 0.2);
    });
  stage(8.4, 0, 24, [{ x: 0, y: 4, w: 1.3, h: 4, top: 'keel' }, { x: 0, y: 13, w: 1.6, h: 6.4, top: 'keel' }], true);
  k.sides(4, () => {
    k.box('redStone', 8.4, 0.9, 0.1, { y: 21.6, z: 4.22 });
    muqarnas(k, 8.3, 22.7, 4.18, 2, 0.8);
    cresting(k, 9.4, 24.7, 4.6, 1.1);
  });
  stage(7.4, 24, 16.4, [{ x: -1.55, y: 3.4, w: 1.3, h: 8.4, top: 'keel' }, { x: 1.55, y: 3.4, w: 1.3, h: 8.4, top: 'keel' }], true);
  k.sides(4, () => {
    k.at({ y: 26.6, z: 3.7 }, () => [-1.55, 1.55].forEach((x) => {
      for (const s of [-0.5, 0, 0.5]) k.block(STONE, 0.18, 0.45, 0.5, { x: x + s, z: 0.25 }, 0.05);
      k.block(STONE, 1.7, 0.16, 0.9, { x, y: 0.45, z: 0.4 }, 0.04);
    }));
    k.box('carved', 7, 1.5, 0.08, { y: 37.4, z: 3.74 });
  });
  balcony(k, 4.75, 41.4, 4);
  k.box(STONE, 8, 0.6, 8, { y: 40.6 });
  // The eight-sided stage.
  k.sides(8, (i) => {
    const w = 5.6 * Math.tan(Math.PI / 8);
    const o: Opening = { x: 0, y: 2.4, w: 0.85, h: 4.6, top: 'keel' };
    k.wall(STONE, w, 10, 0.5, i % 2 ? [] : [o], { y: 41.4, z: 2.8 }, 'dark', 0.4);
    k.frameOf('redStone', o, 0.14, 0.06, { y: 41.4, z: 2.8 });
    if (i % 2) k.box('carved', 0.8, 3.6, 0.05, { y: 43.8, z: 2.82 });
    k.box('redStone', w, 0.5, 0.06, { y: 49.2, z: 2.82 });
    k.at({ ry: Math.PI / 8 }, () => twisted(k, 0, 41.5, acrossFlats(5.6, 8) - 0.05, 9.6, 0.13));
  });
  balcony(k, 3.7, 52.4, 8);
  // The round stage, cut with a zigzag, and the open pavilion.
  k.sheet('ashlarPale', 72, 46, (u, v) => {
    const a = -u * Math.PI * 2;
    const zig = Math.abs(((v * 9 + Math.abs(((u * 12) % 1) - 0.5) * 1.6) % 1) - 0.5) * 2;
    const r = 2.15 - 0.1 * v + 0.13 * Math.min(1, Math.max(0, (zig - 0.35) * 4));
    return [Math.cos(a) * r, 52.4 + v * 8.8, Math.sin(a) * r];
  });
  k.sides(4, () => k.box('dark', 0.7, 2, 0.2, { y: 52.6, z: 2.2 }));
  balcony(k, 2.95, 62.2, 8);
  k.sides(8, () => {
    k.lathe('marble', [[0.2, 0], [0.2, 0.14], [0.13, 0.24], [0.115, 2.7], [0.2, 2.95], [0.2, 3.05]], 14, { y: 62.3, z: 1.5 });
    k.frameOf(STONE, { x: 0, y: 0, w: 0.86, h: 1.05, top: 'keel' }, 0.22, 0.12, { y: 64.9, z: 1.42 });
  });
  k.at({ y: 65.6 }, () => {
    k.sides(8, () => muqarnas(k, 1.35, 0, 1.4, 1, 0.45, 0.3, 0.5));
    k.lathe(STONE, [[0, 0.55], [1.95, 0.55], [1.95, 0.75], [0.95, 0.9], [0.8, 1.2]], 32);
    k.lathe('carved', [[0.8, 1.15], [1.05, 1.5], [1.3, 2], [1.36, 2.5], [1.2, 3.05], [0.75, 3.6], [0.35, 4], [0.22, 4.2]], 32, {}, 4);
    k.lathe('bronze', [[0.26, 4.15], [0.1, 4.4], [0.26, 4.7], [0.26, 4.85], [0.07, 5.05], [0.18, 5.3], [0.05, 5.5], [0.035, 6.6], [0, 6.62]], 16);
    k.coil('bronze', (t) => {
      const a = -2.2 + t * 4.4 - Math.PI / 2;
      return [Math.cos(a) * 0.3, 7 + Math.sin(a) * 0.3];
    }, (t) => 0.02 + 0.06 * Math.sin(t * Math.PI), 24);
  });
}

function mosque(k: Kit) {
  walls(k);
  portal(k);
  // Sourced: four small domes round the large one. Each has a bay of its own here.
  for (const deg of [45, 135, 225, 315]) {
    const a = (deg * Math.PI) / 180;
    const [x, z] = [Math.cos(a) * 17.4, Math.sin(a) * 17.4];
    k.at({ x, z, y: WALL - 0.4 }, () => {
      k.drum(STONE, acrossFlats(10.8, 8), acrossFlats(10.8, 8), 2.6, 8, { ry: Math.PI / 8 });
      k.sides(8, () => {
        k.box('redStone', 4.4, 0.4, 0.08, { y: 1.5, z: 5.41 });
        cresting(k, 4.4, 2.55, 5.3, 0.8);
      });
      dome(k, 4.6, 0, 2.6, 0);
    });
  }
  k.at({ y: WALL - 0.4 }, () => {
    k.sides(8, () => {
      const w = 20.4 * Math.tan(Math.PI / 8);
      const o: Opening[] = [-2.2, 0, 2.2].map((x) => ({ x, y: 1.6, w: 1.1, h: 3.3, top: 'keel' }));
      k.wall(STONE, w, 6.4, 0.7, o, { z: 10.2 }, 'glass', 0.5);
      for (const q of o) {
        k.frameOf('redStone', q, 0.18, 0.06, { z: 10.2 });
        lattice(k, q, 9.9);
      }
      cresting(k, w, 6.35, 10, 1.1);
    });
    k.drum(STONE, acrossFlats(20, 8), acrossFlats(20, 8), 0.4, 8, { y: 6.1, ry: Math.PI / 8 });
    dome(k, 7.6, 0, 6.4, 0);
  });
  k.at({ x: -FLAT - 1.4, z: 6 }, () => minaret(k));
}

function square(k: Kit) {
  ground(k, 'paving', 66, 8000, -0.03);
  city(k, 310, 780);
  // Lawns either side of the way in.
  for (const s of [-1, 1]) for (const [x, z, w, d] of [[38, 62, 40, 26], [62, 8, 26, 60], [58, -52, 40, 34]]) {
    k.block('limestonePale', w + 1, 0.4, d + 1, { x: s * x, z }, 0.08);
    k.box('grass', w, 0.12, d, { x: s * x, z, y: 0.36 });
    for (let i = 0; i < 4; i++) palm(k, s * x + k.rand(-w, w) * 0.42, 0.4, z + k.rand(-d, d) * 0.4, k.rand(6.5, 9));
  }
  for (const [x, z, h] of [[-22, 44, 8.5], [22, 44, 8], [-33, 36, 7.4], [34, 37, 8.8], [-44, 22, 8], [45, 22, 7.2]]) {
    k.block('limestonePale', 3, 0.5, 3, { x, z }, 0.08);
    k.box('grass', 2.5, 0.06, 2.5, { x, z, y: 0.5 });
    palm(k, x, 0.5, z, h);
  }
  for (const [x, z] of [[-14, 47], [14, 47], [-28, 47], [28, 47], [0, 58]]) {
    k.at({ x, z }, () => {
      k.lathe('iron', [[0.24, 0], [0.24, 0.3], [0.12, 0.5], [0.08, 4.4], [0.13, 4.5], [0, 4.6]], 12);
      for (const s of [-1, 1]) {
        k.coil('iron', (t) => [s * 0.62 * t, 4 + 0.35 * Math.sin(t * 2.4)], () => 0.03, 10, {}, 6);
        k.lathe('lamp', [[0.08, 0], [0.19, 0.12], [0.22, 0.26], [0.1, 0.46], [0, 0.48]], 14, { x: s * 0.62, y: 4.24 });
      }
    });
  }
  for (const [x, y, z] of [[2.4, 0.4, FLAT + 6.6], [-4, 0, FLAT + 12], [-5.2, 0, FLAT + 12.6], [12, 0, FLAT + 10], [-16, 0, FLAT + 18], [6, 0, FLAT + 21], [7.1, 0, FLAT + 20.6], [22, 0, FLAT + 8]]) person(k, x, y, z, k.rand(0, 6));
}

export const mursi: Blueprint = {
  centre: [-2, 26, 2], reach: 66, sunFrom: 58, floor: 0, haze: 0.0013, on: 'land',
  build(k, whole) {
    mosque(k);
    if (whole) square(k);
  },
};
