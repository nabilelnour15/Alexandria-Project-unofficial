import { districts, units, type District, type Unit } from '@/data/districtsData';
import { fold } from './text';
import { seaRamp } from './palette';

/** People per km², in five steps. Used for the map colours and the legend. */
export const densitySteps = [1_000, 10_000, 25_000, 50_000] as const;

export const densityLabels = ['Under 1,000', '1,000–10,000', '10,000–25,000', '25,000–50,000', 'Over 50,000'] as const;

export const densityOf = (x: District | Unit): number | undefined => (x.est2023 === undefined ? undefined : x.est2023 / x.km2);

export const densityColor = (density: number): string => seaRamp[densitySteps.filter((s) => density >= s).length];

export const districtById: ReadonlyMap<string, District> = new Map(districts.map((d) => [d.id, d]));
export const unitById: ReadonlyMap<string, Unit> = new Map(units.map((u) => [u.id, u]));
export const unitsOf = (districtId: string): Unit[] =>
  units.filter((u) => u.districtId === districtId).sort((a, b) => (b.est2023 ?? 0) - (a.est2023 ?? 0));

const nf = new Intl.NumberFormat('en');
export const people = (n: number): string => nf.format(n);
/** "28,200": three figures, because the inputs are estimates. */
export const approx = (n: number): string => nf.format(Number(n.toPrecision(3)));
export const area = (km2: number): string => `${nf.format(Number(km2.toPrecision(3)))} km²`;

/** Makes Arabic spelling variants match, and drops accents and hyphens from Latin text. */
const searchable = (s: string): string =>
  fold(s)
    .replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[\u064b-\u0652]/g, '')
    .replace(/[-'’()]/g, ' ').replace(/\b(el|al)\s+/g, '').replace(/\s+/g, ' ').trim();

const unitIndex = units.map((u) => ({
  unit: u,
  text: searchable(`${u.name} ${u.nameAr}`),
}));

export const findUnits = (query: string): Unit[] => {
  const words = searchable(query).split(' ').filter(Boolean);
  if (!words.length) return [];
  return unitIndex.filter((e) => words.every((w) => e.text.includes(w))).map((e) => e.unit);
};
