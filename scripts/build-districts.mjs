// Builds the districts map data from three open datasets. Method and sources: docs/districts-data.md.
//
//   node scripts/build-districts.mjs <folder with zonal.json and alx_admin3.geojson>
//
// Writes src/data/districtsData.ts (names and population) and
// public/geo/alexandria-units.json (simplified boundaries). The inputs are cut from
// large downloads, so they are not kept in the repository.

import fs from 'node:fs';
import path from 'node:path';

const input = process.argv[2];
if (!input) throw new Error('Pass the folder that holds zonal.json and alx_admin3.geojson');
const read = (f) => JSON.parse(fs.readFileSync(path.join(input, f), 'utf8'));
const { res: grid, c06 } = read('zonal.json');
const features = read('alx_admin3.geojson').features;

// CAPMAS census (28 Mar 2017) and mid-2023 estimate per qism, as listed by citypopulation.de.
// Both columns add up exactly to the governorate totals (5,163,750 and 5,546,663).
const DISTRICTS = {
  '001': ['montaza-1', 'Montaza 1', 'أول المنتزه', 1044142, 1113750],
  '002': ['montaza-2', 'Montaza 2', 'ثان المنتزه', 541430, 577525],
  '003': ['raml-1', 'El-Raml 1', 'أول الرمل', 277234, 295738],
  '004': ['raml-2', 'El-Raml 2', 'ثان الرمل', 630062, 672097],
  '005': ['sidi-gaber', 'Sidi Gaber', 'سيدي جابر', 251526, 268294],
  '006': ['bab-sharqi', 'Bab Sharqi', 'باب شرقي', 226644, 241794],
  '007': ['attarin', 'El-Attarin', 'العطارين', 36862, 39327],
  '008': ['moharam-bek', 'Moharam Bek', 'محرم بك', 279899, 298591],
  '009': ['karmouz', 'Karmouz', 'كرموز', 104064, 111006],
  '010': ['labban', 'El-Labban', 'اللبان', 41022, 43764],
  '011': ['mansheya', 'El-Mansheya', 'المنشية', 23442, 25010],
  '012': ['gomrok', 'El-Gomrok', 'الجمرك', 92316, 98474],
  '013': ['mina-el-basal', 'Mina El-Basal', 'مينا البصل', 252549, 269400],
  '014': ['dekheila', 'El-Dekheila', 'الدخيلة', 472721, 504241],
  '015': ['amreya-1', 'El-Amreya 1', 'أول العامرية', 475071, 506717],
  '016': ['amreya-2', 'El-Amreya 2', 'ثان العامرية', 278266, 296789],
  '017': ['borg-el-arab', 'Borg El Arab', 'برج العرب', 89732, 134265],
  '018': ['new-borg-el-arab', 'New Borg El Arab City', 'مدينة برج العرب الجديدة', 43811, 46727],
  '019': ['north-coast', 'North Coast (Alexandria part)', 'الساحل الشمالي', 2957, 3154],
};

// English spellings, in the order of the official codes.
const NAMES = {
  '001': ['El-Tawfiqiya', 'El-Seyouf Bahari', 'El-Seyouf Qibli and Derbala', 'El-Qerdahi', 'El-Mansheya El-Bahariya', 'El-Mohagereen', 'Khorshid El-Bahariya', 'Sidi Bishr Bahari', 'Sidi Bishr Qibli'],
  '002': ['El-Mandara Bahari', 'El-Mandara Qibli', 'El-Maamoura', 'El-Amrawy', 'El-Nasriya', 'Tolombat El-Tabia', 'Abu Qir East', 'Abu Qir West'],
  '003': ['El-Qasai Bahari', 'Zaarbana', 'Bakos', 'San Stefano', 'Fleming'],
  '004': ['Abis 2', 'El-Zahiriya', 'El-Qasai Qibli', 'El-Mahrousa', 'Hagar El-Nawatiya', 'Khorshid', 'Abis 1', 'Dana'],
  '005': ['Abu El-Nawatir', 'El-Riyada', 'Sidi Gaber', 'Ezbet El-Nozha', 'Ezbet Saad', 'Mustafa Kamel and Bulkeley'],
  '006': ['El-Ibrahimiya Bahari', 'El-Ibrahimiya Qibli and El-Hadara Bahari', 'Azarita and Shatby', 'El-Hadara Qibli', 'Bab Sharqi and Wabour El-Mayah', 'Ezbet El-Gamea'],
  '007': ['El-Souri', 'El-Attarin East', 'El-Attarin West', 'El-Morghani', 'El-Mesalla East', 'El-Mesalla West and Sherif Pasha', 'Kom El-Dikka East', 'Kom El-Dikka West'],
  '008': ['El-Bab El-Gedid East', 'El-Bab El-Gedid West and Menasha', 'El-Sobhiya, Ezbet Sharkas and Ezbet Raafat', 'Ambrose and Moharam Bek', 'Paolino and El-Iskandarani', 'Ragheb Pasha', 'Abis 7, 8 and 10'],
  '009': ['El-Kara, El-Tobgiya and Kafr El-Ghatis', 'Bab Sidra El-Barrani East', 'Bab Sidra El-Barrani West', 'Bab Sidra El-Barrani Bahari (Souq El-Ghanam)', 'Gamea Sultan', 'Gheit El-Enab East', 'Gheit El-Enab West', 'Karmouz East', 'Karmouz West', 'Nubar'],
  '010': ['El-Gedad and El-Labban (El-Warsha)', 'El-Geneina El-Saghira and Kom Bakir', 'El-Geneina El-Kebira and Souq El-Maiz', 'El-Hara El-Wasaa and El-Takhshiba', 'El-Sekka El-Gedida and El-Tartoushi', 'El-Sabora', 'El-Nagaa El-Gedid', 'El-Nagaa El-Qadim', 'El-Ayouni (Bab Sidra El-Gowani)', 'El-Sakoniya', 'Haret El-Farahda', 'Souq El-Gomaa and El-Monir', 'Mashmas El-Basal'],
  '011': ['El-Mansheya El-Kobra', 'El-Hamamil', 'Souq El-Barsim', 'El-Maghariba and Souq El-Turk'],
  '012': ['Abu Shousha', 'El-Baraka', 'El-Balaqtariya', 'El-Sayala East', 'El-Sayala West', 'Medawara', 'El-Sayadin', 'Ras El-Tin', 'El-Shamouli', 'Safar', 'The port (El-Mina)'],
  '013': ['El-Borsa', 'El-Amoud', 'Kom El-Shoqafa', 'El-Mafrouza', 'El-Qabbari East and West', 'El-Metras', 'El-Wardian'],
  '014': ['El-Dekheila', 'El-Agami', 'El-Max'],
  '015': ['El-Amreya East', 'El-Amreya West', 'El-Deraa El-Bahari', 'El-Agami El-Qibliya (Om Zegheiw)', 'Krair', 'Zawyet Abdel Qader', 'El-Nahda 1', 'El-Nahda 2', 'Merghem'],
  '016': ['King Mariout', 'El-Hawariya', 'Nagaa El-Omda Khalil', 'Nagaa El-Omda Hindawi', 'El-Wadi', 'Falastin', 'El-Sheikh Mustafa Ismail'],
  '017': ['Borg El Arab town', 'Abu Sir', 'El-Goweira', 'El-Sanaqra', 'El-Gharbaniyat', 'Bahig', 'Hamlis', 'El-Nahda (Borg El Arab)', 'Hod Sakra and Abu Hamad', 'El-Sheikh Abdel Basset Abdel Samad', 'El-Takamol', 'Abu Zahra', 'Village 15', 'The Central Village'],
  '018': ['New Borg El Arab City'],
  '019': ['North Coast area'],
};

// 2006 census district (old boundaries) -> today's district codes.
const OLD_DISTRICTS = {
  'قسم المنتزة': ['001', '002'], 'قسم سيدى جابر': ['005'], 'قسم باب شرقى': ['006'], 'قسم كرموز': ['009'],
  'قسم اللبان': ['010'], 'قسم الجمرك': ['012'], 'قسم برج العرب': ['017'], 'قسم العطارين': ['007'],
  'قسم محرم بك': ['008'], 'قسم أول الرمل': ['003', '004'], 'قسم ثان الرمل': ['003', '004'],
  'قسم العامرية': ['015', '016'], 'قسم مينا البصل': ['013'], 'قسم الدخيلة': ['014'],
};

const norm = (s) =>
  s.replace(/[\u00a0_\-،,]/g, ' ').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
    .replace(/شياخه/g, '').replace(/\s+/g, ' ').trim();

/** The 2006 count, only when exactly one unit in the matching district has the same name. */
const census2006 = (district, nameAr) => {
  const hits = c06.filter((r) => OLD_DISTRICTS[r.d]?.includes(district) && norm(r.n) === norm(nameAr) && r.pop > 0);
  return hits.length === 1 ? hits[0].pop : undefined;
};

/** Rounded so the figure doesn't look more exact than it is. */
const roughly = (n) => (n >= 10_000 ? Math.round(n / 1000) * 1000 : n >= 1000 ? Math.round(n / 100) * 100 : Math.round(n / 50) * 50);

// The grid puts about 24,000 people on the quays of the Western Harbour, which is a working
// port. It gets no estimate, and the district total is shared among the other units.
const NO_ESTIMATE = new Set(['012-011']);
for (const g of grid) if (NO_ESTIMATE.has(g.id.split('.').slice(2).join('-'))) g.wp = 0;

const units = grid.map((g) => {
  const [, , d, u] = g.id.split('.');
  const inDistrict = grid.filter((x) => x.q === g.q).reduce((a, x) => a + x.wp, 0);
  const [districtId, , , , est2023] = DISTRICTS[d];
  return {
    id: `${d}-${u}`,
    districtId,
    name: NAMES[d][Number(u) - 1],
    nameAr: g.ar.replace(/\u00a0/g, ' ').replace(/^شياخ[ةه]\s+/, '').replace(/_/g, ' – ').replace(/\s+/g, ' ').trim(),
    km2: Number(Number(g.km2).toPrecision(3)),
    est2023: g.wp ? roughly((g.wp / inDistrict) * est2023) : undefined,
    census2006: census2006(d, g.ar),
  };
});
for (const u of units) if (!u.name) throw new Error(`No English name for ${u.id} ${u.nameAr}`);

const districts = Object.entries(DISTRICTS).map(([d, [id, name, nameAr, census2017, est2023]]) => ({
  id, name, nameAr, census2017, est2023,
  km2: Number(grid.filter((g) => g.q.endsWith(d)).reduce((a, g) => a + Number(g.km2), 0).toPrecision(4)),
}));

// ---- Boundaries: split rings into arcs shared by neighbours, simplify each arc once ----
const key = ([x, y]) => `${x.toFixed(6)},${y.toFixed(6)}`;
const polysOf = (f) => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates);
const owners = new Map(); // vertex -> units touching it
const neighbours = new Map(); // vertex -> distinct adjacent vertices
features.forEach((f, i) => {
  for (const poly of polysOf(f)) for (const ring of poly) for (let k = 0; k < ring.length - 1; k++) {
    const a = key(ring[k]), b = key(ring[k + 1]);
    if (!owners.has(a)) owners.set(a, new Set());
    owners.get(a).add(i);
    for (const [p, q] of [[a, b], [b, a]]) {
      if (!neighbours.has(p)) neighbours.set(p, new Set());
      neighbours.get(p).add(q);
    }
  }
});
const isNode = (k) => neighbours.get(k).size !== 2;

const SY = Math.cos((31 * Math.PI) / 180);
const dist = ([px, py], [ax, ay], [bx, by]) => {
  const X = (px - ax) * SY, Y = py - ay, dx = (bx - ax) * SY, dy = by - ay;
  const t = Math.max(0, Math.min(1, (X * dx + Y * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(X - t * dx, Y - t * dy);
};
const douglasPeucker = (pts, tol) => {
  if (pts.length < 3) return pts;
  let at = 0, max = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = dist(pts[i], pts[0], pts.at(-1));
    if (d > max) [max, at] = [d, i];
  }
  if (max <= tol) return [pts[0], pts.at(-1)];
  return [...douglasPeucker(pts.slice(0, at + 1), tol).slice(0, -1), ...douglasPeucker(pts.slice(at), tol)];
};

const arcs = new Map(); // canonical arc -> { pts, units }
const areaOf = (i) => Number(features[i].properties.area_sqkm);
const simplifyArc = (pts, unit) => {
  const ks = pts.map(key);
  const rev = ks.at(-1) < ks[0] || (ks[0] === ks.at(-1) && ks.at(-2) < ks[1]);
  const id = (rev ? [...ks].reverse() : ks).join('|');
  if (!arcs.has(id)) {
    const forward = rev ? [...pts].reverse() : pts;
    // Finer for the small inner-city units (about 4 m), coarser for the desert ones (about 35 m).
    const smallest = Math.min(...[...owners.get(ks[Math.floor(ks.length / 2)])].map(areaOf));
    const tol = smallest < 1 ? 0.00004 : smallest < 10 ? 0.0001 : 0.0003;
    const closed = ks[0] === ks.at(-1);
    const mid = Math.floor(forward.length / 2);
    arcs.set(id, {
      units: new Set(),
      pts: closed
        ? [...douglasPeucker(forward.slice(0, mid + 1), tol).slice(0, -1), ...douglasPeucker(forward.slice(mid), tol)]
        : douglasPeucker(forward, tol),
    });
  }
  const arc = arcs.get(id);
  arc.units.add(unit);
  return rev ? [...arc.pts].reverse() : arc.pts;
};

const round = ([x, y]) => [Number(x.toFixed(5)), Number(y.toFixed(5))];
const ringArea = (r) => Math.abs(r.reduce((a, [x, y], i) => { const [nx, ny] = r[(i + 1) % r.length]; return a + x * ny - nx * y; }, 0) / 2);
const simplifyRing = (ring, unit) => {
  const open = ring.slice(0, -1);
  const start = Math.max(0, open.findIndex((p) => isNode(key(p))));
  const pts = [...open.slice(start), ...open.slice(0, start), open[start]];
  const out = [];
  let from = 0;
  for (let i = 1; i < pts.length; i++) {
    if (i === pts.length - 1 || isNode(key(pts[i]))) {
      out.push(...simplifyArc(pts.slice(from, i + 1), unit).slice(0, -1));
      from = i;
    }
  }
  return [...out, out[0]].map(round);
};

const geo = features.map((f, i) => {
  const [, , d, u] = f.properties.adm3_pcode.split('.');
  const polys = polysOf(f)
    .map((poly) => poly.map((ring) => simplifyRing(ring, i)).filter((r) => r.length >= 4))
    .filter((p) => p.length && ringArea(p[0]) > 1e-8);
  return {
    type: 'Feature',
    id: i + 1,
    properties: { id: `${d}-${u}`, d: DISTRICTS[d][0] },
    geometry: { type: 'MultiPolygon', coordinates: polys },
  };
});

const districtIndex = features.map((f) => f.properties.adm2_pcode);
const borders = [...arcs.values()].filter((a) => {
  const ds = new Set([...a.units].map((i) => districtIndex[i]));
  return a.units.size === 1 || ds.size > 1;
});

fs.mkdirSync('public/geo', { recursive: true });
fs.writeFileSync('public/geo/alexandria-units.json', JSON.stringify({
  units: { type: 'FeatureCollection', features: geo },
  borders: { type: 'Feature', properties: {}, geometry: { type: 'MultiLineString', coordinates: borders.map((a) => a.pts.map(round)) } },
}));

const line = (o) => `  { ${Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => `${k}: ${typeof v === 'string' ? JSON.stringify(v) : v}`).join(', ')} },`;
fs.writeFileSync('src/data/districtsData.ts', `// Generated by scripts/build-districts.mjs. Don't edit by hand; see docs/districts-data.md.
// Districts: CAPMAS 2017 census and mid-2023 estimate.
// Units (shiakhas and villages): this site's estimate, see the method in the docs.

export interface District {
  readonly id: string;
  readonly name: string;
  readonly nameAr: string;
  /** Census count, 28 March 2017. */
  readonly census2017: number;
  /** CAPMAS estimate for 1 July 2023. */
  readonly est2023: number;
  readonly km2: number;
}

export interface Unit {
  /** Matches \`properties.id\` in public/geo/alexandria-units.json. */
  readonly id: string;
  readonly districtId: string;
  readonly name: string;
  readonly nameAr: string;
  readonly km2: number;
  /** Rough estimate, rounded. Missing for the port, where nobody is assumed to live. */
  readonly est2023?: number;
  /** 2006 census count, only where a unit with the same name existed. */
  readonly census2006?: number;
}

export const districts: readonly District[] = [
${districts.map(line).join('\n')}
];

export const units: readonly Unit[] = [
${units.map(line).join('\n')}
];
`);

const kb = (f) => `${Math.round(fs.statSync(f).size / 1024)} kB`;
const shared = [...arcs.values()].filter((a) => a.units.size > 1).length;
console.log(`${districts.length} districts, ${units.length} units, ${units.filter((u) => u.census2006).length} with a 2006 count`);
console.log(`${arcs.size} arcs (${shared} shared), ${borders.length} district borders`);
console.log(`geometry ${kb('public/geo/alexandria-units.json')}, data ${kb('src/data/districtsData.ts')}`);
