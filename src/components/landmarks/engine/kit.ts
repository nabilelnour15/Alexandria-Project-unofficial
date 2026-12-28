/**
 * A box of building parts. Models are put together from these in metres, with
 * y up, and everything made of one material ends up in one mesh.
 */
import {
  BoxGeometry, BufferGeometry, Color, CylinderGeometry, Euler, ExtrudeGeometry, Float32BufferAttribute, LatheGeometry,
  Matrix3, Matrix4, Path, Quaternion, Shape, Vector2, Vector3,
} from 'three';
import { surfaces, type Surface, type SurfaceId } from './materials';

export interface Place { x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number; s?: number | readonly [number, number, number] }
export interface Finish {
  /** Multiplies the colour. */
  tint?: number | readonly [number, number, number];
  /** Keep the shape's own texture coordinates, given in repeats. */
  ownUv?: boolean;
  /** Shift the texture, so repeated small blocks don't all look alike. */
  shuffle?: boolean;
}
type Point3 = readonly [number, number, number];
export interface Opening {
  /** Middle of the foot of the opening. */
  x: number;
  y: number;
  w: number;
  h: number;
  top?: 'flat' | 'round' | 'pointed' | 'keel';
}

interface Chunk { position: Float32Array; normal: Float32Array; uv: Float32Array; color: Float32Array }

const hash3 = (x: number, y: number, z: number): number => {
  let h = (x * 374761393 + y * 668265263 + z * 1440662683) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** Smooth noise from 0 to 1. */
export const noise3 = (x: number, y: number, z: number): number => {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const [fx, fy, fz] = [x - i, y - j, z - k];
  const [u, v, w] = [fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy), fz * fz * (3 - 2 * fz)];
  const row = (b: number, c: number) => hash3(i, j + b, k + c) * (1 - u) + hash3(i + 1, j + b, k + c) * u;
  return (row(0, 0) * (1 - v) + row(1, 0) * v) * (1 - w) + (row(0, 1) * (1 - v) + row(1, 1) * v) * w;
};

/** The outline of an opening, for cutting out of a wall. */
export const outlineOf = ({ x, y, w, h, top = 'round' }: Opening, make: Path = new Path()): Path => {
  const [l, r] = [x - w / 2, x + w / 2];
  make.moveTo(l, y);
  make.lineTo(r, y);
  if (top === 'flat') {
    make.lineTo(r, y + h);
    make.lineTo(l, y + h);
  } else if (top === 'round') {
    make.lineTo(r, y + h - w / 2);
    make.absarc(x, y + h - w / 2, w / 2, 0, Math.PI, false);
  } else {
    const rise = top === 'keel' ? w * 0.62 : w * 0.8;
    const spring = y + h - rise;
    make.lineTo(r, spring);
    if (top === 'keel') {
      make.quadraticCurveTo(r, spring + rise * 0.62, x + w * 0.2, spring + rise * 0.78);
      make.lineTo(x, y + h);
      make.lineTo(x - w * 0.2, spring + rise * 0.78);
      make.quadraticCurveTo(l, spring + rise * 0.62, l, spring);
    } else {
      make.quadraticCurveTo(r, spring + rise * 0.7, x, y + h);
      make.quadraticCurveTo(l, spring + rise * 0.7, l, spring);
    }
  }
  make.closePath();
  return make;
};

/** The outer radius of a regular polygon that measures `width` across its flats. */
export const acrossFlats = (width: number, sides: number) => width / 2 / Math.cos(Math.PI / sides);

export class Kit {
  private readonly parts = new Map<SurfaceId, Chunk[]>();
  private frame = new Matrix4();
  private seed: number;
  /** Below this height walls get dirtier. */
  ground = 0;
  /** Leaves out parts smaller than this many metres, for views from far away. */
  smallest = 0;

  constructor(seed = 1) {
    this.seed = seed;
  }

  /** The same "random" numbers every time. */
  rand(from = 0, to = 1): number {
    this.seed = (this.seed * 48271) % 2147483647;
    return from + ((this.seed - 1) / 2147483646) * (to - from);
  }

  pick<T>(list: readonly T[]): T {
    return list[Math.floor(this.rand() * list.length) % list.length];
  }

  private static matrix({ x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1 }: Place): Matrix4 {
    const scale = typeof s === 'number' ? new Vector3(s, s, s) : new Vector3(...s);
    return new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(rx, ry, rz, 'YXZ')), scale);
  }

  /** Builds something in its own coordinates and puts it at `place`. */
  at(place: Place, build: () => void): void {
    const before = this.frame;
    this.frame = before.clone().multiply(Kit.matrix(place));
    build();
    this.frame = before;
  }

  /** The same thing on each side of a square or polygon. */
  sides(n: number, build: (i: number) => void, offset = 0): void {
    for (let i = 0; i < n; i++) this.at({ ry: ((i + offset) / n) * Math.PI * 2 }, () => build(i));
  }

  add(id: SurfaceId, shape: BufferGeometry, place: Place = {}, finish: Finish = {}): void {
    const g = shape.index ? shape.toNonIndexed() : shape;
    const local = Kit.matrix(place);
    const m = this.frame.clone().multiply(local);
    if (this.smallest) {
      shape.computeBoundingSphere();
      if (shape.boundingSphere!.radius * 2 * m.getMaxScaleOnAxis() < this.smallest) return;
    }
    const flip = m.determinant() < 0;
    const nm = new Matrix3().getNormalMatrix(m);
    const p = g.getAttribute('position');
    const n = g.getAttribute('normal');
    const own = finish.ownUv ? g.getAttribute('uv') : undefined;
    const surface: Surface = surfaces[id];
    const count = p.count;
    const out: Chunk = { position: new Float32Array(count * 3), normal: new Float32Array(count * 3), uv: new Float32Array(count * 2), color: new Float32Array(count * 3) };
    const tint = typeof finish.tint === 'number' ? [finish.tint, finish.tint, finish.tint] : (finish.tint ?? [1, 1, 1]);
    const [su, sv] = finish.shuffle ? [this.rand(), this.rand()] : [0, 0];
    const scale = Array.isArray(place.s) ? (place.s as number[]) : [1, 1, 1].map(() => (place.s as number) ?? 1);
    const [a, b, c, v, face] = [new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3()];
    for (let i = 0; i < count; i += 3) {
      a.fromBufferAttribute(p, i);
      b.fromBufferAttribute(p, i + 1);
      c.fromBufferAttribute(p, i + 2);
      face.copy(b).sub(a).cross(v.copy(c).sub(a));
      const [ax, ay, az] = [Math.abs(face.x), Math.abs(face.y), Math.abs(face.z)];
      const flat = ay >= ax && ay >= az;
      const sideways = !flat && ax > az;
      for (let k = 0; k < 3; k++) {
        const from = i + k;
        const to = (flip ? i + ((3 - k) % 3) : from);
        v.fromBufferAttribute(p, from);
        if (own) {
          out.uv[to * 2] = own.getX(from);
          out.uv[to * 2 + 1] = own.getY(from);
        } else {
          const [px, py, pz] = [v.x * scale[0], v.y * scale[1], v.z * scale[2]];
          const [u, w] = flat ? [px, face.y > 0 ? -pz : pz] : sideways ? [face.x > 0 ? -pz : pz, py] : [face.z > 0 ? px : -px, py];
          out.uv[to * 2] = u / surface.tile[0] + su;
          out.uv[to * 2 + 1] = w / surface.tile[1] + sv;
        }
        v.applyMatrix4(m);
        v.toArray(out.position, to * 3);
        // Weather: broad stains, and grime towards the foot of walls.
        const stain = noise3(v.x * 0.11 + 7, v.y * 0.16, v.z * 0.11) * 0.65 + noise3(v.x * 0.7, v.y * 0.5 + 3, v.z * 0.7) * 0.35;
        const low = Math.max(0, 1 - Math.max(0, v.y - this.ground) / 3.5);
        const shade = 1 + (stain - 0.5) * 2 * surface.wear - low * low * surface.wear * 0.9;
        for (let q = 0; q < 3; q++) out.color[to * 3 + q] = tint[q] * shade;
        v.fromBufferAttribute(n, from).applyMatrix3(nm).normalize();
        v.toArray(out.normal, to * 3);
      }
    }
    const list = this.parts.get(id);
    if (list) list.push(out);
    else this.parts.set(id, [out]);
  }

  /** The sea brings its own colours and smooth waves. */
  water(shape: BufferGeometry, y: number): void {
    const colors = shape.getAttribute('color');
    const g = shape.toNonIndexed();
    const before = this.parts.get('sea')?.length ?? 0;
    this.add('sea', g, { y });
    const chunk = this.parts.get('sea')![before];
    chunk.color.set(colors.count === g.getAttribute('position').count ? colors.array : g.getAttribute('color').array);
  }

  /** A box standing on `y`, cut finely enough for the weathering to show on large ones. */
  box(id: SurfaceId, w: number, h: number, d: number, place: Place = {}, finish?: Finish): void {
    const cut = (n: number) => (n > 7 ? Math.min(24, Math.ceil(n / 3.5)) : 1);
    const g = new BoxGeometry(w, h, d, cut(w), cut(h), cut(d));
    g.translate(0, h / 2, 0);
    this.add(id, g, place, finish);
  }

  /** A block with its edges taken off, standing on `y`. */
  block(id: SurfaceId, w: number, h: number, d: number, place: Place = {}, edge = 0.06, finish?: Finish): void {
    const e = Math.min(edge, w / 3, h / 3, d / 3);
    const [x, y, z] = [w / 2, h / 2, d / 2];
    const at = (sx: number, sy: number, sz: number, axis: number): [number, number, number] => [
      sx * (axis === 0 ? x : x - e), sy * (axis === 1 ? y : y - e) + y, sz * (axis === 2 ? z : z - e),
    ];
    const out: number[] = [];
    const quad = (q: [number, number, number][]) => out.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]);
    for (const s of [1, -1]) {
      const turn = (q: [number, number, number][]) => quad(s > 0 ? q : q.reverse());
      turn([at(s, -1, 1, 0), at(s, -1, -1, 0), at(s, 1, -1, 0), at(s, 1, 1, 0)]);
      turn([at(-1, s, 1, 1), at(1, s, 1, 1), at(1, s, -1, 1), at(-1, s, -1, 1)]);
      turn([at(-1, -1, s, 2), at(1, -1, s, 2), at(1, 1, s, 2), at(-1, 1, s, 2)]);
      for (const t of [1, -1]) {
        const bend = (q: [number, number, number][]) => quad(s * t > 0 ? q : q.reverse());
        bend([at(s, -1, t, 0), at(s, 1, t, 0), at(s, 1, t, 2), at(s, -1, t, 2)]);
        bend([at(-1, s, t, 1), at(-1, s, t, 2), at(1, s, t, 2), at(1, s, t, 1)]);
        bend([at(s, t, 1, 0), at(s, t, -1, 0), at(s, t, -1, 1), at(s, t, 1, 1)]);
        for (const r of [1, -1]) {
          const c = [at(s, t, r, 0), at(s, t, r, 1), at(s, t, r, 2)];
          if (s * t * r < 0) c.reverse();
          out.push(...c.flat());
        }
      }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(out, 3));
    g.computeVertexNormals();
    this.add(id, g, place, { shuffle: true, ...finish });
  }

  /** A cylinder, cone or prism standing on `y`. */
  drum(id: SurfaceId, top: number, bottom: number, h: number, sides: number, place: Place = {}, finish?: Finish): void {
    let g: BufferGeometry = new CylinderGeometry(top, bottom, h, sides, Math.max(1, Math.min(16, Math.ceil(h / 3.5))));
    g.translate(0, h / 2, 0);
    if (sides <= 12) {
      g = g.toNonIndexed();
      g.computeVertexNormals();
      this.add(id, g, place, finish);
      return;
    }
    // Round: wrap the texture round it instead of projecting it.
    const uv = g.getAttribute('uv');
    const n = g.getAttribute('normal');
    const p = g.getAttribute('position');
    const [tu, tv] = surfaces[id].tile;
    const r = Math.max(top, bottom);
    const around = Math.max(1, Math.round((Math.PI * 2 * r) / tu));
    for (let i = 0; i < uv.count; i++) {
      if (Math.abs(n.getY(i)) > 0.95) uv.setXY(i, p.getX(i) / tu, -p.getZ(i) / tv);
      else uv.setXY(i, uv.getX(i) * around, p.getY(i) / tv);
    }
    this.add(id, g, place, { ...finish, ownUv: true });
  }

  /** Spins a profile of [radius, height] points. `repeats` sets how often the texture goes round. */
  lathe(id: SurfaceId, profile: readonly (readonly [number, number])[], sides: number, place: Place = {}, repeats?: number, finish?: Finish): void {
    const g = new LatheGeometry(profile.map(([r, y]) => new Vector2(Math.max(r, 0.0001), y)), sides);
    const uv = g.getAttribute('uv');
    const [tu, tv] = surfaces[id].tile;
    const widest = Math.max(...profile.map((p) => p[0]));
    const round = repeats ?? Math.max(1, Math.round((Math.PI * 2 * widest) / tu));
    const lengths = [0];
    for (let i = 1; i < profile.length; i++) lengths.push(lengths[i - 1] + Math.hypot(profile[i][0] - profile[i - 1][0], profile[i][1] - profile[i - 1][1]));
    const up = repeats ? round / (Math.PI * 2 * widest) : 1 / tv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * round, lengths[i % profile.length] * up);
    this.add(id, g, place, { ...finish, ownUv: true });
  }

  /** A flat shape in x and y, given a thickness; its face is at z = 0. */
  slab(id: SurfaceId, shape: Shape, thick: number, place: Place = {}, finish?: Finish, curves = 8, bevel = 0): void {
    const g = new ExtrudeGeometry(shape, {
      depth: thick - bevel * 2, curveSegments: curves,
      bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1,
    });
    g.translate(0, 0, -thick + bevel);
    this.add(id, g, place, finish);
  }

  /** A wall facing +z with real openings through it. `backing` fills them a little way in; `top` is its width at the top. */
  wall(id: SurfaceId, w: number, h: number, thick: number, openings: readonly Opening[], place: Place = {}, backing: SurfaceId | null = 'dark', setBack = 0.7, top = w): void {
    this.at(place, () => {
      const shape = new Shape([new Vector2(-w / 2, 0), new Vector2(w / 2, 0), new Vector2(top / 2, h), new Vector2(-top / 2, h)]);
      // Openings that start at the foot would cut the outline, so lift them a hair.
      shape.holes.push(...openings.map((o) => outlineOf(o.y <= 0 ? { ...o, y: 0.01, h: o.h - 0.01 } : o)));
      this.slab(id, shape, thick);
      if (!backing) return;
      for (const o of openings) this.box(backing, o.w + 0.1, o.h + 0.1, 0.08, { x: o.x, y: o.y - 0.05, z: -Math.min(setBack, thick) });
    });
  }

  /** A curved sheet through points; its front is the side where u runs right and v runs up. */
  sheet(id: SurfaceId, nu: number, nv: number, at: (u: number, v: number) => Point3, place: Place = {}, uvAt?: (u: number, v: number) => readonly [number, number], finish?: Finish): void {
    const position: number[] = [];
    const uv: number[] = [];
    const index: number[] = [];
    for (let j = 0; j <= nv; j++) {
      for (let i = 0; i <= nu; i++) {
        position.push(...at(i / nu, j / nv));
        if (uvAt) uv.push(...uvAt(i / nu, j / nv));
        if (i < nu && j < nv) {
          const p = j * (nu + 1) + i;
          index.push(p, p + 1, p + nu + 2, p, p + nu + 2, p + nu + 1);
        }
      }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(position, 3));
    if (uvAt) g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    g.setIndex(index);
    g.computeVertexNormals();
    this.add(id, g, place, { ...finish, ownUv: !!uvAt });
  }

  /** A round bar bent along a curve that stays in the x–y plane. */
  coil(id: SurfaceId, along: (t: number) => readonly [number, number], radius: (t: number) => number, steps: number, place: Place = {}, sides = 8, finish?: Finish): void {
    this.sheet(id, sides, steps, (u, v) => {
      const [x, y] = along(v);
      const [x0, y0] = along(Math.max(0, v - 0.01));
      const [x1, y1] = along(Math.min(1, v + 0.01));
      const l = Math.hypot(x1 - x0, y1 - y0) || 1;
      const [a, r] = [-u * Math.PI * 2, radius(v)];
      const out = Math.cos(a) * r;
      return [x + ((y1 - y0) / l) * out, y - ((x1 - x0) / l) * out, Math.sin(a) * r];
    }, place, undefined, finish);
  }

  /** A moulded frame round the sides and top of an opening, standing proud of the wall. */
  frameOf(id: SurfaceId, o: Opening, width: number, proud: number, place: Place = {}, finish?: Finish): void {
    // Each outline runs from the left foot to the right foot and on round the top; skip the foot.
    const round = (q: Opening) => outlineOf(q).getPoints(10).slice(1).filter((p, i, all) => !i || p.distanceTo(all[i - 1]) > 1e-4);
    const outer = round({ ...o, w: o.w + width * 2, h: o.h + width * (o.top === 'flat' ? 1 : 1.25) });
    const inner = round(o);
    this.slab(id, new Shape([...outer, ...inner.reverse()]), proud * 2, { ...place, z: (place.z ?? 0) + proud }, finish, 10, Math.min(0.04, proud / 3));
  }

  /** Battlements along a line, each block a little different. */
  merlons(id: SurfaceId, from: readonly [number, number], to: readonly [number, number], y: number, size: readonly [number, number, number], gap: number): void {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const n = Math.max(1, Math.round(length / (size[0] + gap)));
    const ry = -Math.atan2(to[1] - from[1], to[0] - from[0]);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      this.block(id, size[0] * this.rand(0.95, 1.04), size[1] * this.rand(0.96, 1.03), size[2], { x: from[0] + (to[0] - from[0]) * t, y, z: from[1] + (to[1] - from[1]) * t, ry }, 0.07, { tint: this.rand(0.9, 1.06) });
    }
  }

  /** The finished parts, one geometry for each surface. */
  finish(): Map<SurfaceId, BufferGeometry> {
    const done = new Map<SurfaceId, BufferGeometry>();
    for (const [id, chunks] of this.parts) {
      const total = chunks.reduce((n, c) => n + c.position.length / 3, 0);
      const g = new BufferGeometry();
      for (const [key, size] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]] as const) {
        const all = new Float32Array(total * size);
        let o = 0;
        for (const c of chunks) {
          all.set(c[key], o);
          o += c[key].length;
        }
        g.setAttribute(key, new Float32BufferAttribute(all, size));
      }
      done.set(id, g);
    }
    this.parts.clear();
    return done;
  }
}

export const linear = (hex: string): readonly [number, number, number] => {
  const c = new Color(hex);
  return [c.r, c.g, c.b];
};
