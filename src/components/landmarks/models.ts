/**
 * Simple 3D models of the landmarks, in metres. The sizes marked "sourced"
 * are the ones listed with their sources in data/landmarkModels.ts; the rest
 * is judged from photographs and described there as such.
 */
import {
  BoxGeometry, BufferGeometry, CanvasTexture, CircleGeometry, Color, ConeGeometry, CylinderGeometry, DoubleSide,
  ExtrudeGeometry, Float32BufferAttribute, Group, InstancedMesh, LatheGeometry, Mesh, MeshStandardMaterial, Object3D,
  RepeatWrapping, Shape, SphereGeometry, SRGBColorSpace, Vector2, type Material,
} from 'three';
import type { ModelId } from '@/data/placesData';
import { mapPalette, palette } from '@/lib/palette';

const flat = (color: string, extra: Partial<{ roughness: number; metalness: number; opacity: number; transparent: boolean; emissive: string }> = {}) =>
  new MeshStandardMaterial({ color, roughness: 0.9, flatShading: true, ...extra });

const makeMaterials = () => ({
  stone: flat('#DCC9A0'),
  stoneLight: flat('#EADDBF'),
  stoneDark: flat('#BFA878'),
  granite: flat('#B07A66'),
  graniteDark: flat('#93604F'),
  grey: flat('#9A9C9B'),
  concrete: flat('#E9E2D2'),
  brick: flat(palette.terracotta),
  tile: flat('#B8573A'),
  dark: flat('#2B2F33'),
  glass: flat('#8FB6BE', { roughness: 0.3, metalness: 0.1 }),
  bronze: flat('#4E7A6C'),
  asphalt: flat('#6C7075'),
  rock: flat('#A3936F'),
  grass: flat('#9DB08A'),
  leaf: flat('#5F7F55'),
  ground: flat(mapPalette.land),
  water: flat('#A9C9DB', { roughness: 0.4 }),
  fire: flat('#F2B04A', { emissive: '#F08A24' }),
  person: flat(palette.sea),
});
type Mats = ReturnType<typeof makeMaterials>;

const add = <T extends Object3D>(parent: Object3D, child: T, x = 0, y = 0, z = 0): T => {
  child.position.set(x, y, z);
  child.castShadow = child.receiveShadow = true;
  parent.add(child);
  return child;
};

/** A box standing on `y`. */
const box = (g: Object3D, m: Material, w: number, h: number, d: number, x = 0, y = 0, z = 0) =>
  add(g, new Mesh(new BoxGeometry(w, h, d), m), x, y + h / 2, z);

/** A cylinder, cone or prism standing on `y`. */
const drum = (g: Object3D, m: Material, top: number, bottom: number, h: number, sides = 32, x = 0, y = 0, z = 0) =>
  add(g, new Mesh(new CylinderGeometry(top, bottom, h, sides), m), x, y + h / 2, z);

const cone = (g: Object3D, m: Material, r: number, h: number, sides: number, x = 0, y = 0, z = 0) =>
  add(g, new Mesh(new ConeGeometry(r, h, sides), m), x, y + h / 2, z);

/** The outer radius of a regular polygon that measures `width` across its flats. */
const acrossFlats = (width: number, sides: number) => width / 2 / Math.cos(Math.PI / sides);

interface Spot { x: number; y: number; z: number; turn?: number }

/** Many copies of one small box, drawn in one go. */
const copies = (g: Object3D, m: Material, [w, h, d]: [number, number, number], spots: Spot[]) => {
  const mesh = new InstancedMesh(new BoxGeometry(w, h, d), m, spots.length);
  const o = new Object3D();
  spots.forEach((s, i) => {
    o.position.set(s.x, s.y + h / 2, s.z);
    o.rotation.y = s.turn ?? 0;
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  });
  mesh.castShadow = mesh.receiveShadow = true;
  g.add(mesh);
};

/** Evenly spaced spots from a to b. */
const along = (a: [number, number], b: [number, number], y: number, gap: number): Spot[] => {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const n = Math.max(1, Math.round(length / gap));
  const turn = -Math.atan2(b[1] - a[1], b[0] - a[0]);
  return Array.from({ length: n }, (_, i) => {
    const t = (i + 0.5) / n;
    return { x: a[0] + (b[0] - a[0]) * t, y, z: a[1] + (b[1] - a[1]) * t, turn };
  });
};

const around = (r: number, y: number, n: number, x = 0, z = 0): Spot[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return { x: x + Math.cos(a) * r, y, z: z + Math.sin(a) * r, turn: -a + Math.PI / 2 };
  });

const squareEdge = (half: number, y: number, gap: number, x = 0, z = 0): Spot[] => {
  const c: [number, number][] = [[x - half, z - half], [x + half, z - half], [x + half, z + half], [x - half, z + half]];
  return c.flatMap((p, i) => along(p, c[(i + 1) % 4], y, gap));
};

/** An arch-topped opening, as a thin dark shape standing just proud of a wall that faces +z. */
const arch = (g: Object3D, m: Material, w: number, h: number, x: number, y: number, z: number, turn = 0) => {
  const s = new Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2, h - w / 2);
  s.absarc(0, h - w / 2, w / 2, 0, Math.PI, false);
  s.closePath();
  const mesh = add(g, new Mesh(new ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false, curveSegments: 10 }), m), x, y, z);
  mesh.rotation.y = turn;
  return mesh;
};

const palm = (g: Object3D, m: Mats, x: number, y: number, z: number) => {
  drum(g, m.stoneDark, 0.18, 0.28, 6, 7, x, y, z);
  for (let i = 0; i < 7; i++) {
    const leaf = new Mesh(new ConeGeometry(0.42, 3.2, 4), m.leaf);
    leaf.scale.z = 0.3;
    const stalk = new Group();
    leaf.rotation.z = -1.95;
    leaf.position.set(1.45, -0.45, 0);
    leaf.castShadow = true;
    stalk.add(leaf);
    stalk.rotation.y = (i / 7) * Math.PI * 2;
    stalk.position.set(x, y + 6.1, z);
    g.add(stalk);
  }
};

/** People 1.7 m tall, for scale. */
const people = (g: Object3D, m: Mats, spots: [number, number, number][]) => {
  for (const [x, y, z] of spots) {
    drum(g, m.person, 0.2, 0.28, 1.42, 10, x, y, z);
    add(g, new Mesh(new SphereGeometry(0.15, 12, 8), m.person), x, y + 1.55, z);
  }
};

/** A slightly bulbous dome with a finial, standing on `y`. */
const dome = (g: Object3D, m: Mats, r: number, x: number, y: number, z: number) => {
  drum(g, m.stoneLight, r, r, r * 0.5, 28, x, y, z);
  copies(g, m.dark, [r * 0.16, r * 0.28, 0.14], around(r * 1.0, y + r * 0.12, 14, x, z));
  const profile = [[1, 0], [1.05, 0.18], [1.04, 0.42], [0.93, 0.72], [0.72, 1.0], [0.42, 1.24], [0.16, 1.37], [0, 1.42]];
  const shell = new Mesh(new LatheGeometry(profile.map(([a, b]) => new Vector2(a * r, b * r)), 28), m.stoneLight);
  add(g, shell, x, y + r * 0.5, z);
  drum(g, m.bronze, 0.05 * r, 0.09 * r, 0.42 * r, 8, x, y + r * 1.88, z);
  add(g, new Mesh(new SphereGeometry(0.12 * r, 10, 8), m.bronze), x, y + r * 2.0, z);
};

/* ------------------------------------------------------------------------ */

function qaitbay(m: Mats, whole: boolean): Group {
  const g = new Group();
  const keep = new Group();
  // Sourced: 30 × 30 m, 17 m high, three floors, round corner turrets.
  box(keep, m.stone, 30, 17, 30);
  copies(keep, m.stone, [1.1, 1.5, 0.7], squareEdge(14.65, 17, 2.1));
  for (const [x, z] of [[15, 15], [-15, 15], [15, -15], [-15, -15]]) {
    drum(keep, m.stone, 3, 3.2, 18, 24, x, 0, z);
    drum(keep, m.stoneDark, 3.35, 3.05, 0.9, 24, x, 17.6, z);
    copies(keep, m.stone, [0.9, 1.3, 0.6], around(3, 18.5, 10, x, z));
  }
  // The square building on the roof, with the small dome beside it.
  box(keep, m.stone, 10, 4.5, 9, -3, 17, -5);
  copies(keep, m.stone, [0.9, 1.1, 0.6], [...squareEdge(4.4, 21.5, 1.8, -3, -5)]);
  add(keep, new Mesh(new SphereGeometry(2, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), m.stoneLight), 6, 17, -7);
  // Doorway under a projecting box with slots, as over the real entrance.
  arch(keep, m.granite, 5, 7.6, 0, 0, 15.02);
  arch(keep, m.dark, 2.6, 5, 0, 0, 15.2);
  box(keep, m.stone, 6, 3, 1.4, 0, 12, 15.5);
  copies(keep, m.stoneDark, [0.5, 1.1, 1], [-2.4, -0.8, 0.8, 2.4].map((x) => ({ x, y: 10.9, z: 15.4 })));
  for (const turn of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const side = new Group();
    for (const y of [3.4, 8.6, 13]) {
      for (const x of [-10, -5.6, 5.6, 10]) arch(side, m.dark, 0.9, 1.9, x, y, 14.95);
    }
    side.rotation.y = turn;
    keep.add(side);
  }
  keep.position.set(0, 0, -8);
  g.add(keep);
  if (!whole) {
    keep.position.set(0, 0, 0);
    return g;
  }

  // Outer walls: about 17,550 m² (sourced) inside an outline drawn from photographs.
  const outline: [number, number][] = [[-62, -58], [40, -66], [68, -40], [64, 52], [18, 66], [-30, 64], [-64, 40]];
  outline.forEach((a, i) => {
    const b = outline[(i + 1) % outline.length];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const turn = -Math.atan2(b[1] - a[1], b[0] - a[0]);
    const wall = box(g, m.stone, length + 2, 8, 4, (a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2);
    wall.rotation.y = turn;
    const out = [(b[1] - a[1]) / length, -(b[0] - a[0]) / length];
    copies(g, m.stone, [1.2, 1.3, 0.7], along([a[0] + out[0] * 1.6, a[1] + out[1] * 1.6], [b[0] + out[0] * 1.6, b[1] + out[1] * 1.6], 8, 2.3));
    drum(g, m.stone, 4.2, 4.6, 9, 20, a[0], 0, a[1]);
    copies(g, m.stone, [1, 1.2, 0.6], around(3.9, 9, 10, a[0], a[1]));
  });
  const court = new Shape(outline.map(([x, z]) => new Vector2(x, -z)));
  const floor = add(g, new Mesh(new ExtrudeGeometry(court, { depth: 3, bevelEnabled: false }), m.stoneLight), 0, -2.95, 0);
  floor.rotation.x = -Math.PI / 2;
  // The garden, and the long low rooms built against the walls.
  box(g, m.grass, 28, 0.3, 40, -38, 0, -8);
  for (const [x, z] of [[-48, -20], [-40, -22], [-30, -18], [-46, -4], [-34, 0], [-42, 8]]) palm(g, m, x, 0.3, z);
  const rooms = (w: number, x: number, z: number, turn: number) => {
    const row = new Group();
    box(row, m.stone, w, 5, 9);
    box(row, m.stoneLight, w + 0.6, 0.5, 9.6, 0, 5);
    for (let i = 0; i < Math.floor(w / 5); i++) arch(row, m.dark, 2.6, 3.6, -w / 2 + 2.6 + i * 5, 0, 4.45);
    row.position.set(x, 0, z);
    row.rotation.y = turn;
    g.add(row);
  };
  rooms(75, -12, -53, 0.07);
  rooms(60, 57, 6, -Math.PI / 2 - 0.04);
  rooms(40, -20, 55, Math.PI);
  // A lower wall in front of the tower, stepping the court down to the sea.
  box(g, m.stone, 58, 3.4, 2.4, 2, 0, 31);
  copies(g, m.stone, [1.1, 1, 0.6], along([-27, 31.8], [-5, 31.8], 3.4, 2.1));
  copies(g, m.stone, [1.1, 1, 0.6], along([9, 31.8], [31, 31.8], 3.4, 2.1));
  box(g, m.stone, 2.4, 3.4, 32, 31, 0, 15);
  // Rocks round the foot of the walls.
  const rock = new Shape(outline.map(([x, z]) => new Vector2(x * 1.18, -z * 1.18)));
  const shelf = add(g, new Mesh(new ExtrudeGeometry(rock, { depth: 2.4, bevelEnabled: false }), m.rock), 0, -3.2, 0);
  shelf.rotation.x = -Math.PI / 2;
  const sea = add(g, new Mesh(new CircleGeometry(190, 64), m.water), 0, -2.6, 0);
  sea.rotation.x = -Math.PI / 2;
  sea.castShadow = false;
  people(g, m, [[4, 0.05, 14], [6, 0.05, 15.5], [-8, 0.05, 40], [20, 0.05, 22], [21.2, 0.05, 22.5], [40, 0.05, 38]]);
  return g;
}

function pharos(m: Mats, whole: boolean): Group {
  const g = new Group();
  // Sourced widths: 30 m square, 16.4 m octagon, 8.7 m cylinder. Total 110 m, inside the 103–118 m range.
  const tier = (side: number, h: number, y: number, top: number) => {
    const t = drum(g, m.stoneLight, top / Math.SQRT2, side / Math.SQRT2, h, 4, 0, y);
    t.rotation.y = Math.PI / 4;
  };
  tier(30, 60, 0, 26.5);
  box(g, m.stoneLight, 28.6, 2, 28.6, 0, 60);
  copies(g, m.stoneLight, [1.5, 1.6, 0.7], squareEdge(13.9, 62, 2.7));
  for (const turn of [0, 1, 2, 3]) {
    const side = new Group();
    for (let row = 0; row < 8; row++) {
      for (const x of [-7, 0, 7]) arch(side, m.dark, 1, 2.2, x, 9 + row * 6.2, 15 - ((9 + row * 6.2) / 60) * 1.75 + 0.02);
    }
    side.rotation.y = (turn * Math.PI) / 2;
    g.add(side);
  }
  arch(g, m.dark, 3, 6, 0, 0.4, 15.05);
  const octagon = drum(g, m.stoneLight, acrossFlats(15.4, 8), acrossFlats(16.4, 8), 28, 8, 0, 62);
  octagon.rotation.y = Math.PI / 8;
  const rim = drum(g, m.stoneLight, acrossFlats(17.4, 8), acrossFlats(16.4, 8), 1.4, 8, 0, 90);
  rim.rotation.y = Math.PI / 8;
  for (let i = 0; i < 8; i++) {
    const side = new Group();
    for (const y of [66, 74, 82]) arch(side, m.dark, 1, 2.4, 0, y, 8.14 - ((y - 62) / 28) * 0.5);
    side.rotation.y = (i * Math.PI) / 4;
    g.add(side);
  }
  drum(g, m.stoneLight, 4.05, 4.35, 9, 28, 0, 91.4);
  copies(g, m.dark, [0.8, 2, 0.3], around(4.2, 95, 8));
  drum(g, m.stoneLight, 4.6, 4.2, 0.8, 28, 0, 100.4);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    drum(g, m.stoneLight, 0.28, 0.32, 3.6, 10, Math.cos(a) * 3.3, 101.2, Math.sin(a) * 3.3);
  }
  add(g, new Mesh(new SphereGeometry(1.2, 14, 10), m.fire), 0, 102.8, 0);
  cone(g, m.bronze, 4.1, 2, 28, 0, 104.8);
  // The statue on top, as a plain figure: 110 m in all.
  drum(g, m.bronze, 0.35, 0.6, 2.5, 10, 0, 106.6);
  add(g, new Mesh(new SphereGeometry(0.42, 12, 10), m.bronze), 0, 109.55, 0);
  if (whole) {
    box(g, m.stone, 62, 5, 62, 0, -5);
    copies(g, m.stone, [1.4, 1.5, 0.8], squareEdge(30.4, 0, 2.6));
    drum(g, m.rock, 52, 64, 5, 18, 0, -8);
    const sea = add(g, new Mesh(new CircleGeometry(150, 64), m.water), 0, -7.2, 0);
    sea.rotation.x = -Math.PI / 2;
    sea.castShadow = false;
    people(g, m, [[4, 0, 19], [5.2, 0, 20], [-10, 0, 23], [21, 0, 21]]);
  }
  return g;
}

function pillar(m: Mats, whole: boolean): Group {
  const g = new Group();
  // Sourced: 26.85 m in all, the shaft 20.46 m and 2.71 m across at its foot.
  box(g, m.graniteDark, 5, 0.7, 5);
  box(g, m.granite, 4.2, 2, 4.2, 0, 0.7);
  box(g, m.granite, 3.7, 0.4, 3.7, 0, 2.7);
  drum(g, m.granite, 1.45, 1.75, 0.6, 32, 0, 3.1);
  drum(g, m.granite, 1.17, 1.355, 20.46, 40, 0, 3.7);
  const profile = [[1.17, 0], [1.3, 0.12], [1.2, 0.25], [1.32, 0.9], [1.5, 1.5], [1.85, 2.1], [2.0, 2.3], [0, 2.3]];
  add(g, new Mesh(new LatheGeometry(profile.map(([a, b]) => new Vector2(a, b)), 8), m.graniteDark), 0, 24.16, 0);
  box(g, m.graniteDark, 3.7, 0.39, 3.7, 0, 26.46);
  if (!whole) return g;

  drum(g, m.ground, 30, 32, 1.6, 40, 0, -1.6);
  const sphinx = new Group();
  box(sphinx, m.stoneLight, 7, 1.2, 4.2);
  box(sphinx, m.stoneLight, 6, 1.5, 3.2, 0, 1.2);
  box(sphinx, m.granite, 5.2, 0.4, 2, 0, 2.7);
  const body = add(sphinx, new Mesh(new SphereGeometry(1, 18, 12), m.granite), -0.5, 3.8, 0);
  body.scale.set(2, 0.85, 0.85);
  const haunch = add(sphinx, new Mesh(new SphereGeometry(0.95, 16, 12), m.granite), -1.6, 3.8, 0);
  haunch.scale.set(1, 1, 1.05);
  for (const z of [-0.55, 0.55]) box(sphinx, m.granite, 2.4, 0.5, 0.45, 1.4, 3.1, z);
  drum(sphinx, m.granite, 0.55, 0.85, 1.4, 14, 0.9, 3.6, 0);
  add(sphinx, new Mesh(new SphereGeometry(0.55, 18, 14), m.granite), 1.1, 5.35, 0);
  const cloth = drum(sphinx, m.graniteDark, 0.55, 0.95, 1.5, 14, 0.75, 4.3, 0);
  cloth.scale.z = 1.05;
  sphinx.position.set(11, 0, 1);
  sphinx.rotation.y = -Math.PI / 5;
  g.add(sphinx);
  people(g, m, [[4.4, 0, 3], [5.2, 0, 3.6]]);
  return g;
}

function theatre(m: Mats, whole: boolean): Group {
  const g = new Group();
  // Sourced: 13 rows in a horseshoe about 33 m across.
  const start = (-22 * Math.PI) / 180;
  const sweep = (224 * Math.PI) / 180;
  const ring = (inner: number, outer: number, h: number, mat: Material) => {
    const s = new Shape();
    s.absarc(0, 0, outer, start, start + sweep, false);
    s.absarc(0, 0, inner, start + sweep, start, true);
    s.closePath();
    const mesh = add(g, new Mesh(new ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 48 }), mat));
    mesh.rotation.x = -Math.PI / 2;
  };
  const inner = 5.2;
  const deep = 0.72;
  for (let row = 0; row < 13; row++) ring(inner + row * deep, inner + (row + 1) * deep, 0.45 + row * 0.42, row % 2 ? m.stoneLight : m.concrete);
  ring(inner + 13 * deep, 16.5, 6.4, m.stone);
  drum(g, m.stoneLight, inner, inner, 0.12, 48);
  // Columns still standing above the back rows.
  for (const [deg, h] of [[62, 3.4], [74, 4.4], [80, 4.4], [100, 3], [112, 3.8], [132, 2.2]]) {
    const a = (deg * Math.PI) / 180;
    drum(g, m.granite, 0.26, 0.31, h, 14, Math.cos(a) * 15.6, 6.4, -Math.sin(a) * 15.6);
  }
  for (const side of [-1, 1]) {
    box(g, m.stone, 5.5, 4.2, 1.6, side * 12.4, 0, 6.9);
    box(g, m.concrete, 1.3, 1.9, 1.3, side * 3.4, 0, 8.2);
    box(g, m.concrete, 1.7, 0.35, 1.7, side * 3.4, 1.9, 8.2);
  }
  drum(g, m.granite, 0.45, 0.52, 5.6, 18, 8.4, 0.8, 10.5);
  box(g, m.concrete, 1.4, 0.8, 1.4, 8.4, 0, 10.5);
  if (!whole) return g;
  drum(g, m.ground, 30, 31, 0.8, 48, 0, -0.8);
  people(g, m, [[0.6, 0.12, 0.4], [-0.6, 0.12, 1], [1.2, 0, 11], [-9.4, 3.81, -8]]);
  return g;
}

function mursi(m: Mats, whole: boolean): Group {
  const g = new Group();
  // Sourced: eight sides of 22 m; minaret 73 m; one large dome and four small.
  const side = 22;
  const flatTo = side / 2 / Math.tan(Math.PI / 8);
  const corner = side / 2 / Math.sin(Math.PI / 8);
  const wallHeight = 21;
  const block = drum(g, m.stone, corner, corner, wallHeight, 8);
  block.rotation.y = Math.PI / 8;
  const band = drum(g, m.stoneDark, corner + 0.5, corner + 0.1, 1.6, 8, 0, wallHeight - 2.6);
  band.rotation.y = Math.PI / 8;
  for (let i = 0; i < 8; i++) {
    const face = new Group();
    copies(face, m.stoneLight, [0.9, 1.5, 0.5], along([-side / 2, flatTo - 0.1], [side / 2, flatTo - 0.1], wallHeight, 1.6));
    if (i !== 0) {
      for (const x of [-6.5, 0, 6.5]) {
        arch(face, m.stoneLight, 4, 14, x, 1.5, flatTo + 0.02);
        arch(face, m.brick, 2.6, 4.6, x, 2, flatTo + 0.1);
        arch(face, m.dark, 1.7, 3.6, x, 8.6, flatTo + 0.12);
        arch(face, m.dark, 1.6, 3.4, x, 2, flatTo + 0.2);
      }
    }
    face.rotation.y = (i * Math.PI) / 4;
    g.add(face);
  }
  // Entrance block.
  box(g, m.stone, 15, 24, 5, 0, 0, flatTo + 1);
  copies(g, m.stoneLight, [0.9, 1.6, 0.5], along([-7.5, flatTo + 3.2], [7.5, flatTo + 3.2], 24, 1.5));
  box(g, m.stoneDark, 15.5, 1.8, 5.5, 0, 21.4, flatTo + 1);
  arch(g, m.stoneLight, 8.4, 18.5, 0, 0.6, flatTo + 3.52);
  arch(g, m.stoneDark, 6.6, 15, 0, 0.6, flatTo + 3.62);
  arch(g, m.dark, 2.8, 6, 0, 0.6, flatTo + 3.74);
  box(g, m.concrete, 11, 0.6, 5, 0, 0, flatTo + 5.6);
  // The four small domes, each on a corner bay of its own, round the large one.
  for (const deg of [45, 135, 225, 315]) {
    const a = (deg * Math.PI) / 180;
    const [x, z] = [Math.cos(a) * 21.5, Math.sin(a) * 21.5];
    const bay = drum(g, m.stone, 6.6, 6.9, 24, 8, x, 0, z);
    bay.rotation.y = Math.PI / 8;
    dome(g, m, 4.6, x, 24, z);
  }
  const lantern = drum(g, m.stone, 10.2, 10.6, 6, 8, 0, wallHeight);
  lantern.rotation.y = Math.PI / 8;
  dome(g, m, 7.6, 0, wallHeight + 6, 0);

  // Minaret: square, eight-sided, then round, 73 m in all.
  const t = new Group();
  box(t, m.stone, 8.4, 24, 8.4);
  box(t, m.stoneLight, 7.4, 18, 7.4, 0, 24);
  for (const turn of [0, 1, 2, 3]) {
    const face = new Group();
    arch(face, m.stoneDark, 2.6, 9, 0, 28, 3.7);
    arch(face, m.dark, 1.2, 4, 0, 31, 3.82);
    face.rotation.y = (turn * Math.PI) / 2;
    t.add(face);
  }
  box(t, m.stoneDark, 8.8, 1.6, 8.8, 0, 40.4);
  copies(t, m.stoneLight, [0.7, 1, 0.35], squareEdge(4.2, 42, 1.3));
  drum(t, m.stoneLight, 2.5, 2.8, 9.5, 8, 0, 42);
  drum(t, m.stoneDark, 3.4, 2.6, 1.4, 16, 0, 51.5);
  drum(t, m.stoneLight, 2, 2.2, 8.4, 20, 0, 52.9);
  copies(t, m.dark, [0.7, 3.4, 0.2], around(2.1, 55, 8));
  drum(t, m.stoneDark, 2.9, 2.1, 1.3, 16, 0, 61.3);
  drum(t, m.stoneLight, 1.5, 1.7, 3.6, 16, 0, 62.6);
  add(t, new Mesh(new SphereGeometry(1.8, 18, 14), m.stoneLight), 0, 67.4, 0);
  drum(t, m.bronze, 0.06, 0.32, 4, 10, 0, 69);
  t.position.set(-flatTo - 1.4, 0, 6);
  g.add(t);

  if (whole) {
    drum(g, m.ground, 62, 64, 1.2, 64, 0, -1.2);
    people(g, m, [[2.4, 0.6, flatTo + 6], [-4, 0, flatTo + 12], [-5.2, 0, flatTo + 12.6], [12, 0, flatTo + 10]]);
  }
  return g;
}

function library(m: Mats, whole: boolean): Group {
  const g = new Group();
  // Sourced: a circle 160 m across, 32 m at its highest and 12 m below ground at its lowest.
  const r = 80;
  const top = (z: number) => 10 - (z / r) * 22;
  const steps = 128;

  // The wall: granite on the landward half, concrete elsewhere.
  const wall = (from: number, to: number, mat: Material, thick: number, extra: number) => {
    const p: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    const n = Math.round(((to - from) / (Math.PI * 2)) * steps);
    for (let i = 0; i <= n; i++) {
      const a = from + ((to - from) * i) / n;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const y = top(s * r) + extra;
      const o = r + thick;
      p.push(c * o, -13, s * o, c * o, y, s * o, c * r, y, s * r, c * r, -13, s * r);
      const u = (a * r) / 24;
      uv.push(u, -13 / 24, u, y / 24, u, y / 24, u, -13 / 24);
      if (i < n) {
        const k = i * 4;
        for (let q = 0; q < 3; q++) idx.push(k + q, k + q + 1, k + q + 4, k + q + 1, k + q + 5, k + q + 4);
      }
    }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new Float32BufferAttribute(p, 3));
    geo.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    add(g, new Mesh(geo, mat));
  };
  const carved = new MeshStandardMaterial({ map: stoneBlocks(), roughness: 0.95, side: DoubleSide });
  const plain = new MeshStandardMaterial({ color: '#D5D2C8', roughness: 0.9, side: DoubleSide });
  wall(Math.PI * 1.03, Math.PI * 1.97, carved, 3, 1.6);
  wall(-Math.PI * 0.03, Math.PI * 1.03, plain, 1, 0.3);

  // The roof, with its rows of windows turned to the north light.
  const tilt = Math.atan2(22, r);
  const roof = new Group();
  const lid = add(roof, new Mesh(new CircleGeometry(1, 96), m.concrete));
  lid.rotation.x = -Math.PI / 2;
  lid.scale.set(r, r / Math.cos(tilt), 1);
  const [cellW, cellD] = [9.6, 8.4];
  const cells: Spot[] = [];
  for (let zi = -9; zi <= 9; zi++) {
    for (let xi = -8; xi <= 8; xi++) {
      const [x, z] = [xi * cellW, zi * cellD];
      if (Math.hypot(Math.abs(x) + cellW / 2, Math.abs(z) + cellD / 2) < r - 1) cells.push({ x, y: 0.1, z });
    }
  }
  copies(roof, m.grey, [cellW - 1.1, 1, cellD - 1.3], cells);
  copies(roof, m.glass, [cellW - 1.3, 1.5, 2.2], cells.map((c) => ({ ...c, z: c.z + 2.3 })));
  roof.rotation.x = tilt;
  roof.position.y = 10;
  g.add(roof);

  if (whole) {
    // Ground with a round hole, so the low side can sit below street level.
    const land = new Shape();
    land.absarc(0, 0, 122, 0, Math.PI * 2, false);
    const hole = new Shape();
    hole.absarc(0, 0, r + 6, 0, Math.PI * 2, true);
    land.holes.push(hole);
    const ground = add(g, new Mesh(new ExtrudeGeometry(land, { depth: 1, bevelEnabled: false, curveSegments: 64 }), m.ground), 0, -1, 0);
    ground.rotation.x = -Math.PI / 2;
    drum(g, m.water, r + 6, r + 6, 0.5, 96, 0, -13.5);
    const bank = add(g, new Mesh(new CylinderGeometry(r + 6, r + 6, 13, 96, 1, true), plain), 0, -6.6, 0);
    bank.castShadow = false;
    people(g, m, [[6, 0, -94], [8, 0, -95], [-20, 0, -92], [92, 0, 40], [30, 0, 90], [31.5, 0, 91]]);
  }
  return g;
}

/** Granite blocks with shallow carved marks that stand in for the letters. */
function stoneBlocks(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const c = canvas.getContext('2d')!;
  // The same marks every time.
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  c.fillStyle = '#A4A5A2';
  c.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 43) {
    for (let x = 0; x < 512; x += 64) {
      c.fillStyle = `rgba(${rand() > 0.5 ? '255,255,255' : '40,44,48'},${(rand() * 0.12).toFixed(3)})`;
      c.fillRect(x, y, 63, 42);
      if (rand() < 0.4) continue;
      c.strokeStyle = 'rgba(232,230,222,0.85)';
      c.lineWidth = 2.4;
      const [cx, cy, s] = [x + 18 + rand() * 26, y + 21, 6 + rand() * 9];
      c.beginPath();
      if (rand() < 0.45) c.arc(cx, cy, s * 0.7, rand() * 6, rand() * 6 + 3);
      else {
        c.moveTo(cx - s, cy + (rand() - 0.5) * s);
        c.lineTo(cx + (rand() - 0.5) * s, cy - s * 0.8);
        c.lineTo(cx + s, cy + s * rand());
      }
      c.stroke();
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function stanley(m: Mats, whole: boolean): Group {
  const g = new Group();
  // Sourced: six spans of 46 m, 30 m wide, the deck 1.25 m deep in mid-span and 3 m over the piers.
  const span = 46;
  const half = 3 * span;
  const road = 8;
  const deck = new Shape();
  deck.moveTo(-half, road);
  deck.lineTo(half, road);
  for (let i = 0; i < 6; i++) {
    const right = half - i * span;
    if (i === 0) deck.lineTo(right, road - 3);
    deck.quadraticCurveTo(right - span / 2, road + 0.5, right - span, road - 3);
  }
  deck.closePath();
  add(g, new Mesh(new ExtrudeGeometry(deck, { depth: 30, bevelEnabled: false, curveSegments: 16 }), m.concrete), 0, 0, -15);
  box(g, m.asphalt, half * 2, 0.1, 22, 0, road, 0);
  box(g, m.concrete, half * 2, 0.5, 0.8, 0, road, 0);
  for (const z of [-14.8, 14.8]) {
    box(g, m.concrete, half * 2, 0.25, 0.4, 0, road + 1, z);
    copies(g, m.concrete, [0.7, 1.5, 0.6], along([-half, z], [half, z], road, 5.75));
    copies(g, m.dark, [0.12, 1, 0.12], along([-half, z], [half, z], road, 1.15));
  }
  const lamps = [-13.6, 13.6].flatMap((z) => along([-half, z], [half, z], road, span / 2));
  copies(g, m.dark, [0.2, 6, 0.2], lamps);
  copies(g, m.dark, [1.8, 0.15, 0.15], lamps.map((l) => ({ ...l, y: l.y + 5.6 })));
  copies(g, m.stoneLight, [0.45, 0.6, 0.45], lamps.flatMap((l) => [-0.85, 0.85].map((dx) => ({ ...l, x: l.x + dx, y: l.y + 5.7 }))));

  const tower = (x: number, z: number) => {
    const t = new Group();
    box(t, m.concrete, 5.2, road - 1, 5.2, 0, 1);
    box(t, m.brick, 5.35, road - 2.5, 2.6, 0, 1.5);
    box(t, m.brick, 2.6, road - 2.5, 5.35, 0, 1.5);
    // Four legs leave an arch for people on foot, then the shaft.
    for (const a of [-1, 1]) for (const b of [-1, 1]) box(t, m.concrete, 1.2, 4.6, 1.2, a * 1.85, road, b * 1.85);
    box(t, m.concrete, 4.9, 6.4, 4.9, 0, road + 4.6);
    for (const turn of [0, 1, 2, 3]) {
      const face = new Group();
      arch(face, m.brick, 3.1, 5.6, 0, road + 5, 2.42);
      arch(face, m.concrete, 1.9, 3.8, 0, road + 6, 2.5);
      arch(face, m.dark, 1.1, 2.6, 0, road + 6.6, 2.58);
      face.rotation.y = (turn * Math.PI) / 2;
      t.add(face);
    }
    box(t, m.concrete, 6, 1.3, 6, 0, road + 11);
    copies(t, m.concrete, [0.3, 3.4, 0.3], squareEdge(2.4, road + 12.3, 1.2));
    box(t, m.concrete, 5.6, 0.6, 5.6, 0, road + 15.5);
    const roof = cone(t, m.tile, 5.6, 1.9, 4, 0, road + 16.1);
    roof.rotation.y = Math.PI / 4;
    cone(t, m.dark, 0.16, 2.4, 6, 0, road + 17.8);
    t.position.set(x, 0, z);
    g.add(t);
  };
  for (let i = -2; i <= 2; i++) {
    const x = i * span;
    box(g, m.stoneDark, 9, 1.6, 42, x, 0, 0);
    box(g, m.concrete, 3, road - 4, 26, x, 1.6, 0);
    if (Math.abs(i) === 2) {
      tower(x, 17.6);
      tower(x, -17.6);
    } else {
      for (const z of [-16.4, 16.4]) {
        box(g, m.concrete, 4.4, road + 0.6, 2.8, x, 1.6, z);
        box(g, m.brick, 2.8, road - 1.4, 2.9, x, 2.4, z);
        box(g, m.concrete, 2.6, 1, 2.2, x, road + 2.2, z);
      }
    }
  }
  if (whole) {
    for (const s of [-1, 1]) box(g, m.rock, 30, road, 60, s * (half + 15), 0, 0);
    const sea = add(g, new Mesh(new CircleGeometry(220, 64), m.water), 0, 0.3, 0);
    sea.rotation.x = -Math.PI / 2;
    sea.castShadow = false;
    people(g, m, [[86, road, 12.6], [98, road, 12.4], [40, road, 12.6], [41, road, 12.2], [-50, road, -12.6]]);
  }
  return g;
}

const builders: Record<ModelId, (m: Mats, whole: boolean) => Group> = { qaitbay, pharos, pillar, theatre, mursi, library, stanley };

export const buildModel = (id: ModelId): Group => builders[id](makeMaterials(), true);

/** Where each one stands when they are shown side by side: x, z, then how high and how far across its name floats. */
export const lineUp: Record<ModelId, readonly [number, number, number, number]> = {
  pharos: [-120, 30, 110, 0],
  mursi: [-48, 30, 47, 8],
  qaitbay: [20, 36, 24, 0],
  theatre: [64, 44, 11, 0],
  pillar: [100, 44, 27, 0],
  library: [160, -90, 36, 10],
  stanley: [-50, -170, 28, 70],
};

/** All of them at one scale, without their surroundings. */
export function buildLineUp(): Group {
  const g = new Group();
  const m = makeMaterials();
  for (const id of Object.keys(lineUp) as ModelId[]) {
    const model = builders[id](m, false);
    const [x, z] = lineUp[id];
    model.position.set(x, id === 'stanley' ? -0.5 : 0, z);
    g.add(model);
  }
  // Ground with a cut-out for the half of the library that sits below it.
  const [lx, lz] = lineUp.library;
  const land = new Shape();
  land.absarc(0, 0, 330, 0, Math.PI * 2, false);
  const hole = new Shape();
  hole.absarc(lx, -lz, 82, 0, Math.PI * 2, true);
  land.holes.push(hole);
  const ground = add(g, new Mesh(new ExtrudeGeometry(land, { depth: 1, bevelEnabled: false, curveSegments: 72 }), m.ground), 0, -1, 0);
  ground.rotation.x = -Math.PI / 2;
  ground.castShadow = false;
  people(g, m, [[79, 0, 60], [81, 0, 61], [40, 0, 62], [-90, 0, 62], [-88, 0, 62]]);
  return g;
}

export const skyColor = new Color(palette.seaMist);
