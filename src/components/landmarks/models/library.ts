/**
 * Bibliotheca Alexandrina. The circle, height and depth are sourced. The rest is
 * measured from the architects' published plans and sections, and from photographs.
 * Here +z points to the sea and +x to the square in front of the library.
 */
import { Path, Shape } from 'three';
import { linear, type Kit } from '../engine/kit';
import { boulder, city, distanceTo, palm, person, sea } from '../engine/scenery';
import type { SurfaceId } from '../engine/materials';
import type { Blueprint } from './types';

type P2 = readonly [number, number];
type P3 = readonly [number, number, number];

// Sourced: a circle 160 m across, 32 m at its highest and 12 m below ground at its lowest.
const R = 80;
/** The whole drum leans towards the sea: this many metres for each metre up. */
const LEAN = 0.144;
/** The roof is a flat plane, `rise` metres high in the middle and falling by `FALL` a metre towards the sea. */
const FALL = 0.283;
const MIDDLE = 10.15;
const TILT = Math.atan(FALL);
/** The straight front that cuts the circle, and where the raised wing steps out past it. */
const FRONT = 41;
const WING = -26;
/** Underside of the raised wing. */
const LIFT = 5.6;
const THICK = 1.1;
const COLUMN = { tint: [0.5, 0.49, 0.46] as const };
/** Grey paving, as in the photographs. */
const STONE = [0.62, 0.73, 0.9] as const;

const deg = Math.PI / 180;
const WING_END = Math.asin(WING / R) + Math.PI * 2;
const NORTH = Math.acos(FRONT / R);
const SOUTH = Math.PI * 2 - NORTH;
/** Width of the wing at its glass end. */
const WING_X = Math.cos(WING_END) * R;

const roofAt = (z: number) => MIDDLE - FALL * z;
/** Where the roof meets something that leans like the drum and stands at `z` on the ground. */
const roofOver = (z: number) => roofAt(z) / (1 + FALL * LEAN);
const onDrum = (a: number, r: number, y: number): P3 => [Math.cos(a) * r, y, Math.sin(a) * r + LEAN * y];
const head = (a: number) => Math.max(0.6, roofOver(Math.sin(a) * R) + 0.5);
/** The granite floats over a covered walk on the city side, then comes down to the ground. */
const foot = (a: number) => {
  const t = Math.min(1, Math.max(0, (a - 246 * deg) / (18 * deg)));
  return -1.6 + (LIFT + 1.6) * t * t * (3 - 2 * t);
};
/** The hole the sunken part needs in the ground, as [x, z]. */
export const libraryHole = (): P2[] => [[FRONT, -68], [FRONT, 68], ...arc(NORTH, SOUTH, R - 0.4, 90)];
/** Whether a point of the roof lies inside its outline, with a margin. */
const onRoof = (x: number, z: number, margin = 0) => {
  const base = z - LEAN * roofAt(z);
  return Math.hypot(x, base) < R - THICK - margin && (x < FRONT - margin || base < WING - margin);
};

const curved = (k: Kit, id: SurfaceId, from: number, to: number, r: number, low: (a: number) => number, high: (a: number) => number, outwards = true) => {
  const angle = (u: number) => (outwards ? to + (from - to) * u : from + (to - from) * u);
  const y = (a: number, v: number) => low(a) + (Math.max(low(a), high(a)) - low(a)) * v;
  const [w, h] = id === 'library' ? [96, 36] : [6, 6];
  k.sheet(id, Math.max(4, Math.ceil(Math.abs(to - from) * 60)), 6, (u, v) => onDrum(angle(u), r, y(angle(u), v)), {},
    (u, v) => [((outwards ? -1 : 1) * angle(u) * r) / w, (y(angle(u), v) + 1.6) / h]);
};
const ring = (k: Kit, id: SurfaceId, from: number, to: number, at: (a: number) => number, up: boolean) =>
  k.sheet(id, 200, 1, (u, v) => {
    const a = from + (to - from) * u;
    return onDrum(a, up ? R - THICK * (1 - v) : R - THICK * v, at(a));
  });
/** A flat shape on the ground, from its corners as [x, z]. */
const flat = (points: readonly P2[]) => {
  const s = new Shape();
  points.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z)));
  s.closePath();
  return s;
};
const arc = (from: number, to: number, r: number, steps: number): P2[] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / steps;
    return [Math.cos(a) * r, Math.sin(a) * r];
  });

function wall(k: Kit) {
  curved(k, 'library', NORTH, WING_END, R, foot, head);
  // On the sea side the carved wall goes on inside, down to the sunken roof.
  curved(k, 'library', NORTH, 165 * deg, R - THICK, (a) => roofOver(Math.sin(a) * R) - 0.5, head, false);
  ring(k, 'graniteGrey', NORTH, WING_END, head, true);
  ring(k, 'graniteGrey', 246 * deg, WING_END, foot, false);
  k.sheet('graniteGrey', 1, 6, (u, v) => onDrum(WING_END, R - THICK * (1 - u), LIFT + (head(WING_END) - LIFT) * v));

  // Behind the covered walk: dark glass, and round columns under the wall.
  curved(k, 'glass', 246 * deg, SOUTH, R - 5, () => -0.2, () => LIFT + 0.4);
  for (let i = 0; i < 10; i++) {
    const a = (262 + i * 8) * deg;
    k.drum('aluminium', 0.72, 0.72, LIFT + 0.6, 28, { x: Math.cos(a) * (R - 2), z: Math.sin(a) * (R - 2) }, COLUMN);
  }
  for (const [x, z] of [[46, -33], [58.5, -33], [46, -47], [57, -45]]) k.drum('aluminium', 0.72, 0.72, LIFT + 0.6, 28, { x, z }, COLUMN);
  for (let i = 0; i < 9; i++) {
    const a = (172 + i * 8) * deg;
    k.at({ x: Math.cos(a) * (R + 0.06), y: 1.2, z: Math.sin(a) * (R + 0.06), ry: Math.PI / 2 - a }, () => k.box('dark', 3.2, 0.9, 0.2));
  }
}

function front(k: Kit) {
  const z0 = MIDDLE / FALL;
  const lean = Math.atan(LEAN);
  const metal = (x: number, z: number, from: number, to: number, w = 0.12, d = 0.26) => {
    if (to - from > 0.3) k.box('aluminium', d, (to - from) / Math.cos(lean), w, { x, y: from, z: z + LEAN * from, rx: lean });
  };
  // The long glass front falls away with the roof.
  k.sheet('glassPale', 48, 4, (u, v) => {
    const z = z0 + (WING - z0) * u;
    const top = roofOver(z);
    const y = Math.min(top, LIFT) + (top - Math.min(top, LIFT)) * v;
    return [FRONT, y, z + LEAN * y];
  });
  for (let z = WING + 1.63; z < z0; z += 1.63) metal(FRONT + 0.1, z, LIFT, roofOver(z));
  for (const y of [LIFT, 8.6, 11.6, 14.6]) {
    const end = Math.min((MIDDLE - y) / FALL, z0);
    const start = WING + LEAN * y;
    if (end > start) k.box('aluminium', 0.3, y === LIFT ? 0.7 : 0.14, end - start, { x: FRONT + 0.1, y, z: (start + end) / 2 });
  }
  // The entrance floor is set back under it, behind columns.
  k.box('glass', 0.2, LIFT, z0 - 18 - WING, { x: FRONT - 3, z: (WING + z0 - 18) / 2 });
  k.box('concrete', 3.4, 0.4, z0 - 18 - WING, { x: FRONT - 1.4, y: LIFT - 0.3, z: (WING + z0 - 18) / 2 });
  k.sheet('glassPale', 12, 1, (u, v) => {
    const z = z0 + (z0 - 18 - z0) * u;
    return [FRONT, v * Math.min(LIFT, roofOver(z)), z];
  });
  for (let z = WING + 3; z < z0 - 18; z += 9.8) k.drum('aluminium', 0.5, 0.5, LIFT, 24, { x: FRONT - 0.4, z }, COLUMN);
  for (let z = WING + 1.2; z < z0 - 18; z += 2.45) k.box('aluminium', 0.14, LIFT, 0.12, { x: FRONT - 2.85, z });
  // The roof's edge along the cut, above the ground and below it.
  const length = Math.hypot(1, FALL);
  for (const [from, to] of [[WING + 3, z0], [z0, 69]]) {
    k.box('aluminium', 0.9, 0.8, (to - from) * length, { x: FRONT - 0.2, y: roofAt((from + to) / 2) - 0.45, z: (from + to) / 2, rx: TILT });
  }
  k.sheet('plaster', 24, 3, (u, v) => {
    const z = z0 - 2 + (71 - z0) * u;
    return [FRONT - 0.3, roofAt(z) - 0.8 + (0.5 - roofAt(z) + 0.8) * v, z];
  });
  k.box('plaster', 0.9, 0.7, 69 - z0 + 1, { x: FRONT + 0.1, y: -0.1, z: (69 + z0) / 2 });

  // The glass end of the raised wing: two floors, the lower one set back behind a terrace.
  const top = roofOver(WING);
  const split = 9.9;
  const pane = (from: number, to: number, back: number) =>
    k.sheet('glassPale', 16, 3, (u, v) => {
      const y = from + (to - from) * v;
      return [FRONT + (WING_X - 0.9 - FRONT) * u, y, WING + LEAN * y - back];
    });
  pane(split, top, 0);
  pane(LIFT, split, 2.4);
  for (let i = 1; i <= 16; i++) {
    const x = FRONT + ((WING_X - 0.9 - FRONT) * i) / 16;
    k.at({ x: x - FRONT - 0.1 }, () => metal(FRONT, WING + 0.1, split, top, 0.24, 0.12));
    k.at({ x: x - FRONT - 0.1 }, () => metal(FRONT, WING - 2.3, LIFT, split, 0.2, 0.1));
  }
  const beam = (y: number, h: number, d: number, back = 0) => k.box('aluminium', WING_X - FRONT, h, d, { x: (FRONT + WING_X) / 2, y, z: WING + LEAN * y - back });
  beam(split - 0.35, 0.6, 0.5);
  beam(split - 0.35, 0.3, 2.6, 1.2);
  beam((split + top) / 2, 0.14, 0.3);
  beam(top - 0.3, 0.8, 0.6);
  beam(LIFT + 1.6, 0.08, 0.1);
  for (let i = 0; i <= 14; i++) k.box('aluminium', 0.06, 1.2, 0.06, { x: FRONT + 0.6 + ((WING_X - FRONT - 1.2) * i) / 14, y: LIFT + 0.5, z: WING + LEAN * LIFT + 0.1 });
  const floor: P2[] = [[FRONT - 1, WING], ...arc(WING_END, SOUTH, R - THICK / 2, 24), [FRONT - 1, -R * 0.86]];
  k.slab('concrete', flat(floor), 0.7, { rx: -Math.PI / 2, y: LIFT + 0.6, z: LEAN * LIFT });
  // Under the wing the ground floor carries on along the line of the front.
  k.box('glass', 0.2, LIFT, 40, { x: FRONT, z: WING - 20 });
  for (let i = 0; i < 9; i++) k.box('aluminium', 0.2, LIFT, 0.14, { x: FRONT + 0.1, z: WING - 1 - i * 4.8 });
}

// The grid of roof bays, measured from the roof plan. The columns run from the front to the east.
const BAY = 9.8;
const ROW = 14.7;
const column = (i: number) => 38.8 - i * BAY;
const row = (j: number) => 60.2 - j * ROW;
/** How many bays have an "eyelid" window in each row, from and to. */
const LIDS: readonly P2[] = [[0, 8], [0, 10], [4, 11], [4, 11], [4, 11], [4, 11], [4, 11]];
/** Bays with flat glass over the inner courts: column, row, and how much of the bay is glass. */
const COURTS: readonly P3[] = [[1, 2, 0.5], [2, 2, 0.5], [1, 3, 1], [1, 4, 0.55], [2, 4, 0.55], [-2, 6, 0.6], [-1, 6, 0.6], [0, 6, 0.6], [1, 6, 0.6], [2, 6, 0.6], [4, 7, 0.9], [5, 7, 0.9], [1, 7, 0.5], [2, 7, 0.5]];

function roof(k: Kit) {
  const cos = Math.cos(TILT);
  const pale = [1.12, 1.1, 1.04] as const;
  k.at({ y: MIDDLE, rx: TILT }, () => {
    const at = (x: number, z: number): P2 => [x, z / cos];
    const edge = (a: number): P2 => {
      const z = Math.sin(a) * (R - THICK / 2);
      return at(Math.cos(a) * (R - THICK / 2), z + LEAN * roofOver(z));
    };
    const outline = Array.from({ length: 201 }, (_, i) => edge(NORTH + ((WING_END - NORTH) * i) / 200));
    const corner = at(FRONT, WING + LEAN * roofOver(WING));
    k.slab('aluminium', flat([...outline, corner]), 0.7, { rx: -Math.PI / 2 }, { tint: pale });

    // Follows a straight line across the roof and gives the stretch of it that lies on the roof.
    const stretch = (inside: (t: number) => boolean): P2 | undefined => {
      let [from, to] = [Infinity, -Infinity];
      for (let t = -82; t <= 82; t += 0.25) {
        if (!inside(t)) continue;
        from = Math.min(from, t);
        to = Math.max(to, t);
      }
      return to - from > 2 ? [from, to] : undefined;
    };
    // Deep gutters run across the slope, and flat ribs run down it.
    for (let j = 0; j <= 9; j++) {
      const s = stretch((x) => onRoof(x, row(j), 0.3));
      if (!s) continue;
      const [x, w, z] = [(s[0] + s[1]) / 2, s[1] - s[0], row(j) / cos];
      k.box('aluminium', w, 0.5, 0.7, { x, z: z + 0.6 }, { tint: pale });
      k.box('aluminium', w, 0.5, 0.7, { x, z: z - 0.6 }, { tint: pale });
      k.box('dark', w, 0.08, 0.5, { x, z });
    }
    for (let i = -3; i <= 12; i++) {
      const s = stretch((z) => onRoof(column(i), z, 0.3));
      if (s) k.box('aluminium', 0.75, 0.32, (s[1] - s[0]) / cos, { x: column(i), z: (s[0] + s[1]) / 2 / cos }, { tint: pale });
    }
    // Panel joints.
    for (let i = -3; i < 12; i++) {
      for (const f of [1 / 3, 2 / 3]) {
        const x = column(i) - BAY * f;
        const s = stretch((z) => onRoof(x, z, 0.8));
        if (s) k.box('iron', 0.05, 0.015, (s[1] - s[0]) / cos, { x, z: (s[0] + s[1]) / 2 / cos });
      }
    }

    const [hw, hd] = [BAY / 2 - 0.5, (ROW / 2 - 1.05) / cos];
    LIDS.forEach(([from, to], j) => {
      for (let i = from; i < to; i++) {
        k.at({ x: column(i) - BAY / 2, y: 0.03, z: (row(j) - ROW / 2) / cos }, () => {
          // The panel lifts along the bay's diagonal like an eyelid, so its window looks away from the sun.
          const lift = (t: number) => 1.3 * Math.sin(Math.PI * t) ** 0.9;
          const across = (t: number): P2 => [hw - 2 * hw * t, hd - 2 * hd * t];
          k.sheet('aluminium', 18, 6, (u, v) => {
            const [x, z] = across(1 - u);
            return [x + (hw - x) * v, 0.02 + lift(1 - u) * (1 - v) ** 3, z + (-hd - z) * v];
          }, {}, undefined, { tint: pale });
          k.sheet('glassPale', 18, 1, (u, v) => {
            const [x, z] = across(1 - u);
            return [x, lift(1 - u) * v, z];
          });
          k.sheet('aluminium', 18, 1, (u, v) => {
            const [x, z] = across(1 - u);
            return [x - 0.12, lift(1 - u) + 0.02 - 0.16 * (1 - v), z + 0.1];
          }, {}, undefined, { tint: 1.3 });
          // The white triangle in front of it has two narrow windows.
          k.sheet('white', 1, 1, (u, v) => {
            const [x, z] = across(1 - v);
            return [-hw + (x + hw) * u, 0.02, z];
          }, {}, undefined, { tint: 1.12 });
          for (const [x, z] of [[-2.6, 3.2], [0.4, 5.1]]) k.box('glass', 2.5, 0.05, 0.55, { x, z, y: 0.02, ry: -0.12 });
        });
      }
    });
    for (const [i, j, part] of COURTS) {
      const [x, z] = [column(i) - BAY / 2, (row(j) - (ROW * part) / 2 - 0.6) / cos];
      if (!onRoof(x + hw, z * cos, 0.5)) continue;
      const d = (ROW * part - 1.6) / cos;
      k.box('glass', hw * 2 - 0.6, 0.1, d, { x, z });
      for (const s of [-1, -0.33, 0.33, 1]) k.box('aluminium', 0.12, 0.2, d, { x: x + s * (hw - 0.3), z });
      for (let s = 0; s <= 4; s++) k.box('aluminium', hw * 2 - 0.6, 0.18, 0.1, { x, z: z - d / 2 + (d * s) / 4 });
    }
  });
}

/** The planetarium: a ribbed ball in a square pit. */
function planetarium(k: Kit) {
  const [half, deep] = [11.5, 11];
  k.at({ x: PLANET[0], z: PLANET[1] }, () => {
    k.sides(4, () => {
      k.sheet('plaster', 6, 4, (u, v) => {
        const w = 7 + (half - 7) * v;
        return [(0.5 - u) * 2 * -w, -deep + deep * v, -w];
      });
      k.block('limestonePale', half * 2 + 1, 0.5, 0.6, { z: half + 0.2 }, 0.06);
      k.box('aluminium', half * 2, 0.07, 0.07, { z: half + 0.2, y: 1.25 });
      for (let i = 0; i < 9; i++) k.box('aluminium', 0.06, 0.8, 0.06, { x: -half + (i * half) / 4, y: 0.5, z: half + 0.2 });
    });
    k.box('concrete', 15, 0.4, 15, { y: -deep - 0.3 });
    // Bands with grooves between them, like the hoops in the section.
    const profile: P2[] = [];
    const bands = 17;
    for (let i = 0; i < bands; i++) {
      for (const [f, r] of [[0.02, 8.72], [0.1, 9], [0.5, 9], [0.9, 9], [0.98, 8.72]]) {
        const a = ((i + f) / bands) * Math.PI;
        profile.push([Math.sin(a) * r, -Math.cos(a) * r]);
      }
    }
    k.lathe('aluminium', profile, 72, { y: -1.4, rx: Math.PI / 2 }, undefined, { tint: [0.24, 0.25, 0.27] });
    for (const x of [-1.2, 1.2]) k.box('aluminium', 0.4, 0.3, 9, { x, y: 0, z: -8 });
  });
}

/** The conference centre next door, with its folded roof. */
function hall(k: Kit) {
  const outline: P2[] = [[66, 34], [66, -5], [88, -18], [114, -8], [114, 36], [88, 46]];
  const [x0, x1] = [64, 116];
  const span = (x: number): P2 => {
    const t = (x - x0) / (x1 - x0);
    const wide = t < 0.45 ? 21 + (12.5 * t) / 0.45 : 33.5 - (10.5 * (t - 0.45)) / 0.55;
    return [14 - wide, 14 + wide];
  };
  const folds = 6;
  const height = (x: number, z: number) => {
    const [a, b] = span(x);
    const t = (x - x0) / (x1 - x0);
    const q = Math.min(1, Math.max(0, (z - a) / (b - a))) * folds;
    const wave = 1 - Math.abs((q % 1) * 2 - 1);
    return 12.5 - 1 * t + wave * 4.2 * (1 - 0.85 * t);
  };
  const grey = [0.3, 0.34, 0.31] as const;
  // Each fold has an underside too, so that the roof casts a whole shadow.
  for (const under of [false, true]) for (let f = 0; f < folds * 2; f++) {
    k.sheet('aluminium', 14, 2, (u0, v) => {
      const u = under ? 1 - u0 : u0;
      const x = x0 + (x1 - x0) * u;
      const [a, b] = span(x);
      const z = b + (a - b) * ((f + v) / (folds * 2));
      // A hair inside each fold, so its edge isn't read as the next one.
      return [x, height(x, a + (b - a) * Math.min(0.99999, 1 - (f + v) / (folds * 2))) - (under ? 0.35 : 0), z];
    }, {}, undefined, { tint: grey });
  }
  outline.forEach(([ax, az], i) => {
    const [bx, bz] = outline[(i + 1) % outline.length];
    k.sheet('concrete', 48, 6, (u, v) => {
      const [x, z] = [ax + (bx - ax) * u, az + (bz - az) * u];
      const inset = 1 - 0.07 * (1 - v);
      return [90 + (x - 90) * inset, v * (height(x, z) - 0.1), 14 + (z - 14) * inset];
    }, {}, undefined, { tint: [0.7, 0.76, 0.84] });
    const [dx, dz, l] = [bx - ax, bz - az, Math.hypot(bx - ax, bz - az)];
    k.at({ x: 90 + ((ax + bx) / 2 - 90) * 0.985, z: 14 + ((az + bz) / 2 - 14) * 0.985, ry: -Math.atan2(dz, dx) }, () => {
      k.box('glass', l * 0.72, 2.6, 0.6, { y: 7.2 });
      for (let q = 0; q < 12; q++) k.box('concrete', 0.18, 2.6, 0.9, { x: l * 0.72 * (q / 11 - 0.5), y: 7.2 });
    });
  });
  k.block('aluminium', 16, 6, 30, { x: 124, z: 10 }, 0.2, COLUMN);
  k.block('aluminium', 26, 4, 12, { x: 118, z: -22, ry: 0.3 }, 0.2, COLUMN);
}

const PLANET: P2 = [57.5, 104.5];
const PIT: readonly P2[] = [[50, 86], [63, 86], [54, 69]];
/** The seafront road bends round the library. */
const roadZ = (x: number) => {
  const d = Math.abs(x - 40);
  return d < 300 ? 152 - 0.0016 * d * d : 8 - 0.96 * (d - 300);
};
/** Outer edge of the pool, from the bridge round to the east. */
const POOL: readonly P2[] = [[43, 122], [20, 124], [0, 122], [-24, 115], [-46, 104], [-64, 89], [-78, 70], [-86, 48], [-88, 24], [-84, 4]];

function site(k: Kit) {
  const shore: P2[] = [];
  for (let x = -440; x <= 520; x += 20) shore.push([x, roadZ(x) + 27]);
  const land: P2[] = [[-7000, -6800], ...shore.map((p): P2 => p), [7000, -6300], [7000, -7000], [-7000, -7000]];
  const base = flat(land);
  const cut = (points: readonly P2[]) => {
    const hole = new Path();
    points.forEach(([x, z], i) => (i ? hole.lineTo(x, -z) : hole.moveTo(x, -z)));
    hole.closePath();
    base.holes.push(hole);
  };
  cut([[FRONT, -68], [FRONT, 0], [FRONT, 68], ...POOL, ...arc(177 * deg, SOUTH, R - 0.4, 60)]);
  cut([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]): P2 => [PLANET[0] + x * 11.5, PLANET[1] + z * 11.5]));
  cut(PIT);
  k.slab('paving', base, 1.6, { rx: -Math.PI / 2, y: -0.02 }, { tint: STONE });
  // Dark strips set into the square.
  for (let i = 0; i < 90; i++) {
    const [x, z] = [k.rand(50, 132), k.rand(-70, 122)];
    const inPit = (Math.abs(x - PLANET[0]) < 13 && Math.abs(z - PLANET[1]) < 15) || (x < 66 && z > 64 && z < 90);
    if (!inPit) k.box('asphalt', 0.45, 0.02, k.rand(3, 7), { x, z });
  }

  // The pool wraps round the sea side, level with the square.
  k.slab('sea', flat([...POOL, ...arc(177 * deg, NORTH, R - 0.3, 60)]), 0.3, { rx: -Math.PI / 2, y: -0.45 }, { tint: linear('#2b6b5c') });
  for (let i = 1; i < POOL.length; i++) {
    const [[ax, az], [bx, bz]] = [POOL[i - 1], POOL[i]];
    k.block('limestonePale', Math.hypot(bx - ax, bz - az) + 0.5, 0.5, 0.8, { x: (ax + bx) / 2, z: (az + bz) / 2, y: -0.05, ry: -Math.atan2(bz - az, bx - ax) }, 0.06);
  }
  PIT.forEach(([ax, az], i) => {
    const [bx, bz] = PIT[(i + 1) % 3];
    k.sheet('concrete', 4, 2, (u, v) => [bx + (ax - bx) * u, -4 + 4 * v, bz + (az - bz) * u]);
    k.sheet('concrete', 4, 2, (u, v) => [ax + (bx - ax) * u, -4 + 4 * v, az + (bz - az) * u]);
    k.block('limestonePale', Math.hypot(bx - ax, bz - az), 0.6, 0.4, { x: (ax + bx) / 2, z: (az + bz) / 2, ry: -Math.atan2(bz - az, bx - ax) }, 0.05);
  });
  k.box('concrete', 16, 0.2, 20, { x: 56, y: -4.2, z: 78 });

  // The seafront: two carriageways with a green strip between, a wide pavement and a sea wall.
  const ribbon = (id: SurfaceId, off: number, wide: number, y: number) =>
    k.sheet(id, 160, 1, (u, v) => {
      const x = -430 + 940 * u;
      return [x, y, roadZ(x) + off + wide * (0.5 - v)];
    });
  ribbon('asphalt', -8, 11, 0.03);
  ribbon('asphalt', 8, 11, 0.03);
  ribbon('grass', 0, 3.4, 0.1);
  for (let x = -330; x < 420; x += 9) {
    for (const off of [-10, -6.2, 6.2, 10]) {
      const slope = (roadZ(x + 1) - roadZ(x - 1)) / 2;
      k.box('white', 3.6, 0.02, 0.16, { x, y: 0.04, z: roadZ(x) + off, ry: -Math.atan(slope) });
    }
  }
  for (let i = 1; i < shore.length; i++) {
    const [[ax, az], [bx, bz]] = [shore[i - 1], shore[i]];
    const l = Math.hypot(bx - ax, bz - az);
    k.block('limestonePale', l + 0.2, 1, 0.9, { x: (ax + bx) / 2, z: (az + bz) / 2 - 0.6, ry: -Math.atan2(bz - az, bx - ax) }, 0.1);
    k.box('concrete', l + 0.2, 6, 1, { x: (ax + bx) / 2, z: (az + bz) / 2 - 0.5, y: -6.1, ry: -Math.atan2(bz - az, bx - ax) });
    if (Math.abs(ax - 40) < 330) for (let q = 0; q < 8; q++) {
      const t = k.rand();
      boulder(k, ax + (bx - ax) * t + k.rand(-2, 2), k.rand(-4.2, -2.6), az + (bz - az) * t + k.rand(1.5, 12), k.rand(1.2, 3));
    }
  }
  const toLand = distanceTo([[-900, -1500], ...shore, [900, -1500]]);
  k.at({ z: 400 }, () => sea(k, -3.4, 420, (x, z) => toLand(x, z + 400) - 6));

  // The street on the city side, and the footbridge that runs along the whole front and over it.
  k.box('asphalt', 640, 0.05, 15, { x: 30, z: -122, y: -0.02 });
  for (let i = 0; i < 70; i++) k.box('white', 3.6, 0.02, 0.16, { x: -285 + i * 9, y: 0.04, z: -122 });
  const deck = (from: number, to: number) => {
    const [z, l] = [(from + to) / 2, Math.abs(to - from)];
    k.at({ x: FRONT + 4, z }, () => {
      k.block('aluminium', 3.8, 0.45, l, { y: LIFT }, 0.12, { tint: 1.15 });
      for (const s of [-1, 1]) {
        k.box('aluminium', 0.09, 0.08, l, { x: s * 1.75, y: LIFT + 1.55 });
        k.box('aluminium', 0.05, 0.05, l, { x: s * 1.75, y: LIFT + 1.05 });
        for (let q = 0; q <= l / 2.45; q++) k.box('aluminium', 0.06, 1.1, 0.06, { x: s * 1.75, y: LIFT + 0.45, z: -l / 2 + q * 2.45 });
      }
      for (let q = 0; q < l / ROW - 0.4; q++) k.drum('aluminium', 0.32, 0.32, LIFT, 20, { z: -l / 2 + 4 + q * ROW }, COLUMN);
    });
  };
  deck(121, WING + 1);
  deck(-63, -150);
  for (let s = 0; s < 32; s++) k.block('paving', 3.6, 0.18, 0.42, { x: FRONT + 4, y: LIFT + 0.2 - s * 0.178, z: -150.2 - s * 0.38 }, 0.03);

  planetarium(k);
  hall(k);

  for (const x of [84, 96, 108]) for (const z of [80, 90, 100, 110]) {
    k.block('limestonePale', 2.4, 0.5, 2.4, { x, z }, 0.08);
    palm(k, x, 0.4, z, k.rand(4, 5.5));
  }
  for (const [x, z, w, d] of [[-122, 40, 40, 70], [-128, -50, 44, 70], [6, -168, 170, 50], [150, 78, 40, 40]]) {
    k.block('limestonePale', w + 1, 0.4, d + 1, { x, z }, 0.08);
    k.box('grass', w, 0.12, d, { x, z, y: 0.36 });
    for (let i = 0; i < 4; i++) palm(k, x + k.rand(-w, w) * 0.42, 0.4, z + k.rand(-d, d) * 0.42, k.rand(6, 9));
  }
  for (let x = -200; x < 300; x += 40) palm(k, x, 0, roadZ(x) + 19, k.rand(6, 8));
  // Bollards round the foot of the granite, as in the photographs.
  for (let i = 0; i < 40; i++) {
    const a = (262 + i * 2.3) * deg;
    k.drum('concrete', 0.14, 0.14, 1, 12, { x: Math.cos(a) * 92, z: Math.sin(a) * 92 });
  }
  city(k, 165, 1000, (x, z) => z < roadZ(x) - 48 && (z < -205 || (z > -95 && (x > 180 || x < -160))) && Math.hypot(x - 95, z - 40) > 95);
  for (const [x, z] of [[52, 4], [54, 6], [60, -2], [49, -12], [57, -22], [70, -34], [66, 58], [72, 60], [80, 66], [48, 40], [86, -40], [88, -41], [92, 74], [70, 120], [74, 121], [50, -30], [20, -92], [-10, -96], [22, -93], [100, 96]]) person(k, x, 0, z, k.rand(0, 6));
}

export const library: Blueprint = {
  centre: [20, 6, 10], reach: 135, sunFrom: 128, floor: -12, haze: 0.0009, on: 'land',
  build(k, whole) {
    wall(k);
    front(k);
    roof(k);
    if (whole) site(k);
  },
};
