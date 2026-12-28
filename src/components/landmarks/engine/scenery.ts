/** What stands round the landmarks: sea, ground, boulders, palms and people. */
import { BoxGeometry, BufferGeometry, Float32BufferAttribute } from 'three';
import { linear, noise3, type Kit, type Place } from './kit';
import { boxCage, smooth, type Point } from './subdivide';

const DEEP = linear('#0a4a52');
const SHALLOW = linear('#1c7f7c');
const FOAM = linear('#e6efec');

/** Swell height at a point, in metres. */
const swell = (x: number, z: number): number =>
  0.34 * Math.sin(x * 0.11 + z * 0.05) + 0.24 * Math.sin(-x * 0.07 + z * 0.17 + 1.3) + 0.15 * Math.sin(x * 0.29 + z * 0.21 + 0.4) + 0.09 * Math.sin(x * 0.47 - z * 0.38 + 2.1);

/** Open water out to the horizon. `shore` gives the distance to land, for shallows and surf. */
export function sea(k: Kit, level: number, reach: number, shore: (x: number, z: number) => number, rough = 1): void {
  const [spokes, rings] = [300, 150];
  const position: number[] = [];
  const color: number[] = [];
  const index: number[] = [];
  for (let r = 0; r <= rings; r++) {
    const t = r / rings;
    const radius = t < 0.7 ? (t / 0.7) * reach : reach * (1 + (((t - 0.7) / 0.3) ** 4) * 40);
    for (let i = 0; i <= spokes; i++) {
      const a = (i / spokes) * Math.PI * 2;
      const [x, z] = [Math.cos(a) * radius, Math.sin(a) * radius];
      // Flatten the swell where the mesh gets too coarse to carry it.
      const calm = 1 - Math.min(1, Math.max(0, (radius / reach - 0.45) / 0.6));
      position.push(x, swell(x, z) * calm * rough, z);
      const d = radius < reach * 1.05 ? shore(x, z) : 999;
      const near = Math.exp(-Math.max(0, d) / 26);
      const lace = noise3(x * 0.32, 0, z * 0.32) * 0.6 + noise3(x * 0.95, 5, z * 0.95) * 0.4;
      const foam = Math.min(1, Math.max(0, Math.exp(-Math.max(0, d) / 6.5) * 1.75 - 0.42 + (lace - 0.5) * 1.7)) * (d < 45 ? 1 : 0);
      for (let c = 0; c < 3; c++) {
        const water = DEEP[c] + (SHALLOW[c] - DEEP[c]) * near * 0.85;
        color.push(water + (FOAM[c] - water) * foam);
      }
      // Nothing well inside the land, where it would never be seen.
      if (r < rings && i < spokes && d > -40) {
        const p = r * (spokes + 1) + i;
        index.push(p, p + 1, p + spokes + 1, p + 1, p + spokes + 2, p + spokes + 1);
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(position, 3));
  g.setAttribute('color', new Float32BufferAttribute(color, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  k.water(g, level);
}

/** Flat ground out to the horizon, finer in the middle. */
export function ground(k: Kit, id: 'gravel' | 'paving' | 'grass', inner: number, outer: number, y: number, bumps = 0, hole?: number): void {
  const [spokes, rings] = [96, 40];
  const position: number[] = [];
  const index: number[] = [];
  for (let r = 0; r <= rings; r++) {
    const t = r / rings;
    const radius = (hole ?? 0) + (inner - (hole ?? 0)) * Math.min(1, t / 0.7) + (t > 0.7 ? (outer - inner) * ((t - 0.7) / 0.3) ** 3 : 0);
    for (let i = 0; i <= spokes; i++) {
      const a = (i / spokes) * Math.PI * 2;
      const [x, z] = [Math.cos(a) * radius, Math.sin(a) * radius];
      position.push(x, bumps ? (noise3(x * 0.16, 1, z * 0.16) - 0.5) * bumps + (noise3(x * 0.7, 2, z * 0.7) - 0.5) * bumps * 0.25 : 0, z);
      if (r < rings && i < spokes) {
        const p = r * (spokes + 1) + i;
        index.push(p, p + 1, p + spokes + 1, p + 1, p + spokes + 2, p + spokes + 1);
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(position, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  k.add(id, g, { y });
}

let shapes: BufferGeometry[] | undefined;
/** A weathered boulder about 1 m across, scaled by `size`. */
export function boulder(k: Kit, x: number, y: number, z: number, size: number): void {
  shapes ??= [1, 2, 3, 4, 5, 6].map((n) =>
    smooth(boxCage(1.25, 0.95 + (n % 3) * 0.12, 1.15), 2, ([px, py, pz]: Point): Point => {
      // Keep it blocky, then chip it.
      const f = 1 + (noise3(px * 2.4 + n * 9, py * 2.4, pz * 2.4) - 0.5) * 0.55 + (noise3(px * 6 + n * 5, py * 6, pz * 6) - 0.5) * 0.16;
      return [Math.sign(px) * Math.abs(px) ** 0.72 * 0.86 * f, Math.sign(py) * Math.abs(py) ** 0.72 * 0.86 * f, Math.sign(pz) * Math.abs(pz) ** 0.72 * 0.86 * f];
    }),
  );
  const t = k.rand(0.72, 1.12);
  k.add('rock', k.pick(shapes), { x, y, z, rx: k.rand(-0.5, 0.5), ry: k.rand(0, 6.3), rz: k.rand(-0.5, 0.5), s: [size * k.rand(0.8, 1.3), size * k.rand(0.7, 1), size * k.rand(0.8, 1.25)] }, { shuffle: true, tint: [t, t * k.rand(0.95, 1.0), t * k.rand(0.88, 1)] });
}

const frond = (length: number, droop: number): BufferGeometry => {
  const position: number[] = [];
  const steps = 26;
  const at = (t: number): [number, number] => [length * t * (1 - 0.16 * t), length * (0.42 * t - droop * t * t)];
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const [x, y] = at(t);
    const [x1, y1] = at(Math.min(1, t + 0.035));
    const long = length * 0.21 * Math.sin(Math.PI * Math.min(1, t * 0.88 + 0.12)) + 0.08;
    for (const side of [-1, 1]) {
      position.push(x, y, 0, x1, y1, 0, x + long * 0.62, y - long * 0.42, side * long);
    }
    const [x0, y0] = at((i - 1) / steps);
    const w = 0.05 * (1 - t) + 0.012;
    position.push(x0, y0, -w, x0, y0, w, x, y, w * 0.8, x0, y0, -w, x, y, w * 0.8, x, y, -w * 0.8);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(position, 3));
  g.computeVertexNormals();
  return g;
};
let fronds: BufferGeometry[] | undefined;

/** A date palm. */
export function palm(k: Kit, x: number, y: number, z: number, height = 7.5): void {
  fronds ??= [0.35, 0.62, 0.9, 1.15].map((d) => frond(3.4, d));
  const [lx, lz] = [k.rand(-0.05, 0.05), k.rand(-0.05, 0.05)];
  k.at({ x, y, z, rx: lx, rz: lz }, () => {
    const rings: [number, number][] = [];
    const n = Math.round(height / 0.24);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const r = 0.24 - 0.07 * t + 0.16 * Math.exp(-t * 16);
      rings.push([r * 1.14, t * height], [r * 0.92, Math.min(height, t * height + 0.13)]);
    }
    k.lathe('bark', rings, 12);
    k.drum('bark', 0.34, 0.2, 0.6, 14, { y: height - 0.35 });
    const count = 34;
    for (let i = 0; i < count; i++) {
      const t = i / count;
      const shape = fronds![Math.min(3, Math.floor(t * 4))];
      k.add('leaf', shape, { y: height + 0.12, ry: i * 2.4, rz: 0.62 - t * 0.95, s: k.rand(0.86, 1.1) }, { tint: t > 0.88 ? [1.7, 1.25, 0.8] : k.rand(0.8, 1.25) });
    }
  });
}

/** Someone 1.7 m tall, for scale: a smooth figure, all in one colour. */
export function person(k: Kit, x: number, y: number, z: number, ry = 0): void {
  k.at({ x, y, z, ry }, () => {
    for (const side of [-1, 1]) {
      k.lathe('person', [[0, 0], [0.06, 0.01], [0.065, 0.1], [0.075, 0.45], [0.095, 0.8], [0, 0.86]], 10, { x: side * 0.09, z: side * 0.05 });
      k.lathe('person', [[0, 0], [0.045, 0.02], [0.05, 0.3], [0.06, 0.58], [0, 0.62]], 8, { x: side * 0.235, y: 0.8, z: -side * 0.04, rz: side * 0.1 });
    }
    k.lathe('person', [[0, 0], [0.16, 0.02], [0.15, 0.2], [0.19, 0.48], [0.17, 0.58], [0.06, 0.65], [0.055, 0.72]], 14, { y: 0.8, s: [1.1, 1, 0.72] });
    k.lathe('person', [[0, 0], [0.07, 0.02], [0.105, 0.11], [0.1, 0.19], [0.06, 0.25], [0, 0.265]], 12, { y: 1.45, s: [0.92, 1, 1.05] });
  });
}

/** Plain blocks far off, standing in for the city around. They copy no real buildings. */
export function city(k: Kit, from: number, to: number, open: (x: number, z: number) => boolean = () => true): void {
  const step = 38;
  const n = Math.ceil(to / step);
  for (let i = -n; i <= n; i++) {
    for (let j = -n; j <= n; j++) {
      const [x, z] = [i * step + k.rand(-4, 4), j * step + k.rand(-4, 4)];
      const d = Math.hypot(x, z);
      if (d < from || d > to || k.rand() < 0.12 || !open(x, z)) continue;
      // Whole floors and pairs of bays, so no window is cut.
      const [w, h, l] = [6.4 * Math.round(k.rand(3, 4.4)), 3.2 * Math.round(k.rand(3, 8)), 6.4 * Math.round(k.rand(2.5, 4.4))];
      const tone = k.rand(0.75, 1.1);
      const tint = [tone, tone * k.rand(0.9, 1), tone * k.rand(0.78, 0.98)] as const;
      k.at({ x, z }, () => {
        k.sides(4, (side) => {
          const [wide, deep] = side % 2 ? [l, w] : [w, l];
          k.sheet('facade', 1, 1, (u, v) => [(u - 0.5) * wide, v * h, deep / 2], {}, undefined, { tint });
          k.add('plaster', new BoxGeometry(wide, 1, 0.3), { y: h + 0.5, z: deep / 2 - 0.15 }, { tint });
        });
        k.add('concrete', new BoxGeometry(w, 0.2, l), { y: h });
        k.add('plaster', new BoxGeometry(5, 3, 4), { x: k.rand(-4, 4), y: h + 1.5, z: k.rand(-4, 4) }, { tint });
      });
    }
  }
}

/** Scatters boulders of `size` between two distances outside a closed outline. */
export function rubble(k: Kit, outline: readonly (readonly [number, number])[], from: number, to: number, count: number, y: number, size: readonly [number, number]): void {
  const edges = outline.map((a, i) => {
    const b = outline[(i + 1) % outline.length];
    return { a, b, length: Math.hypot(b[0] - a[0], b[1] - a[1]) };
  });
  const total = edges.reduce((s, e) => s + e.length, 0);
  for (let i = 0; i < count; i++) {
    let d = k.rand(0, total);
    const e = edges.find((q) => (d -= q.length) < 0) ?? edges[0];
    const t = k.rand();
    const [ox, oz] = [(e.b[1] - e.a[1]) / e.length, -(e.b[0] - e.a[0]) / e.length];
    const off = k.rand();
    const out = from + (to - from) * off;
    boulder(k, e.a[0] + (e.b[0] - e.a[0]) * t + ox * out + k.rand(-2, 2), y + (1 - off) * k.rand(0, 1.4), e.a[1] + (e.b[1] - e.a[1]) * t + oz * out + k.rand(-2, 2), k.rand(size[0], size[1]));
  }
}

export const distanceTo = (outline: readonly (readonly [number, number])[]) => (x: number, z: number): number => {
  let [best, inside] = [Infinity, false];
  for (let i = 0; i < outline.length; i++) {
    const [ax, az] = outline[i];
    const [bx, bz] = outline[(i + 1) % outline.length];
    const [dx, dz] = [bx - ax, bz - az];
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside;
  }
  return inside ? -best : best;
};

export type { Place };
