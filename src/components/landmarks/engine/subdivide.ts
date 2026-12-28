/** Catmull–Clark subdivision: turns a rough cage of four-sided faces into a smooth surface. */
import { BufferGeometry, Float32BufferAttribute } from 'three';

export type Point = readonly [number, number, number];
export interface Cage {
  readonly points: readonly Point[];
  readonly faces: readonly (readonly [number, number, number, number])[];
}

const mean = (points: readonly Point[]): Point => {
  const s = [0, 0, 0];
  for (const p of points) for (let i = 0; i < 3; i++) s[i] += p[i];
  return [s[0] / points.length, s[1] / points.length, s[2] / points.length];
};

export function subdivide({ points, faces }: Cage): Cage {
  const centres = faces.map((f) => mean(f.map((i) => points[i])));
  const edges = new Map<string, { ends: [number, number]; faces: number[]; id: number }>();
  const touching: number[][] = points.map(() => []);
  const edgesAt: { ends: [number, number]; faces: number[]; id: number }[][] = points.map(() => []);
  faces.forEach((f, fi) =>
    f.forEach((a, k) => {
      const b = f[(k + 1) % 4];
      touching[a].push(fi);
      const key = a < b ? `${a}_${b}` : `${b}_${a}`;
      const seen = edges.get(key);
      if (seen) seen.faces.push(fi);
      else {
        const e = { ends: [a, b] as [number, number], faces: [fi], id: 0 };
        edges.set(key, e);
        edgesAt[a].push(e);
        edgesAt[b].push(e);
      }
    }),
  );
  const next: Point[] = points.map((p, i) => {
    const open = edgesAt[i].filter((e) => e.faces.length === 1);
    if (open.length) {
      // On the rim, follow the rim only.
      const m = mean(open.map((e) => mean([points[e.ends[0]], points[e.ends[1]]])));
      return [(p[0] + m[0]) / 2, (p[1] + m[1]) / 2, (p[2] + m[2]) / 2];
    }
    const n = touching[i].length;
    if (!n) return p;
    const f = mean(touching[i].map((fi) => centres[fi]));
    const r = mean(edgesAt[i].map((e) => mean([points[e.ends[0]], points[e.ends[1]]])));
    return [0, 1, 2].map((c) => (f[c] + 2 * r[c] + (n - 3) * p[c]) / n) as unknown as Point;
  });
  const firstCentre = next.length;
  next.push(...centres);
  for (const e of edges.values()) {
    e.id = next.length;
    next.push(mean([points[e.ends[0]], points[e.ends[1]], ...(e.faces.length === 2 ? e.faces.map((f) => centres[f]) : [])]));
  }
  const edge = (a: number, b: number) => edges.get(a < b ? `${a}_${b}` : `${b}_${a}`)!.id;
  return {
    points: next,
    faces: faces.flatMap((f, fi) => f.map((a, k) => [a, edge(a, f[(k + 1) % 4]), firstCentre + fi, edge(f[(k + 3) % 4], a)] as const)),
  };
}

export function smooth(cage: Cage, times: number, shape?: (p: Point) => Point): BufferGeometry {
  let c = cage;
  for (let i = 0; i < times; i++) c = subdivide(c);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute((shape ? c.points.map(shape) : c.points).flat(), 3));
  geometry.setIndex(c.faces.flatMap(([a, b, d, e]) => [a, b, d, a, d, e]));
  geometry.computeVertexNormals();
  return geometry;
}

/** A box-shaped cage, for boulders and bodies. */
export const boxCage = (w: number, h: number, d: number): Cage => ({
  points: [[-w, -h, -d], [w, -h, -d], [w, h, -d], [-w, h, -d], [-w, -h, d], [w, -h, d], [w, h, d], [-w, h, d]].map(([x, y, z]) => [x / 2, y / 2, z / 2] as const),
  faces: [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [0, 4, 7, 3]],
});

/** A tube-like cage through rings of `sides` points, closed at both ends when `sides` is 4. */
export const ringCage = (rings: readonly (readonly Point[])[]): Cage => {
  const n = rings[0].length;
  const faces: [number, number, number, number][] = [];
  for (let r = 0; r < rings.length - 1; r++) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      faces.push([r * n + i, r * n + j, (r + 1) * n + j, (r + 1) * n + i]);
    }
  }
  const last = (rings.length - 1) * n;
  if (n === 4) faces.push([3, 2, 1, 0], [last, last + 1, last + 2, last + 3]);
  if (n === 8) {
    faces.push([7, 2, 1, 0], [7, 6, 3, 2], [6, 5, 4, 3]);
    faces.push([last, last + 1, last + 2, last + 7], [last + 2, last + 3, last + 6, last + 7], [last + 3, last + 4, last + 5, last + 6]);
  }
  return { points: rings.flat(), faces };
};
