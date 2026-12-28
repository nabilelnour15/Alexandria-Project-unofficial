// Places on the city map (/map) and in the trip planner (/visit#plan).
//
// - Photos and descriptions of sights come from visitData.ts through `sight`, so they are
//   written once. Only places that aren't listed there have their own `blurb`.
// - Positions come from OpenStreetMap (© OpenStreetMap contributors, ODbL), checked December 2026.
// - `minutes` is this site's own rough visit length. No source publishes one, so the UI says so.
// - `hours` is the window the planner uses. Where sources disagree it holds the part they share,
//   and `label` tells the reader what to check. Prices are never listed: they go stale.

import { attractionCategories, type Attraction } from './visitData';
import type { Confidence } from './facts';
import type { YearMonth } from '../lib/dates';

export const placeKinds = [
  { id: 'sight', label: 'Landmarks' },
  { id: 'museum', label: 'Museums' },
  { id: 'faith', label: 'Places of worship' },
  { id: 'sea', label: 'Beaches and gardens' },
  { id: 'food', label: 'Food and cafés' },
  { id: 'market', label: 'Markets and shops' },
  { id: 'stay', label: 'Places to stay' },
  { id: 'transport', label: 'Stations' },
] as const;
export type PlaceKind = (typeof placeKinds)[number]['id'];

export const interests = [
  { id: 'ancient', label: 'Ancient Alexandria' },
  { id: 'museums', label: 'Museums and art' },
  { id: 'sea', label: 'Sea and gardens' },
  { id: 'faith', label: 'Mosques, churches, synagogue' },
  { id: 'city', label: 'City life and markets' },
  { id: 'family', label: 'With children' },
] as const;
export type Interest = (typeof interests)[number]['id'];

/** Stretches of the city, west to east. */
export const areas = {
  anfushi: 'Anfushi and Qaitbay',
  karmouz: 'Karmouz',
  downtown: 'Downtown and Raml Station',
  shatby: 'Shatby',
  stanley: 'Stanley to San Stefano',
  smouha: 'Smouha',
  sidibishr: 'Sidi Bishr and Miami',
  montaza: 'Montaza and Maamoura',
} as const;
export type Area = keyof typeof areas;

/** One or two words, for tight lists. */
export const shortArea: Record<Area, string> = {
  anfushi: 'Anfushi', karmouz: 'Karmouz', downtown: 'Downtown', shatby: 'Shatby',
  stanley: 'Stanley', smouha: 'Smouha', sidibishr: 'Sidi Bishr', montaza: 'Montaza',
};

/** Weekday as in Date.getDay(): 0 = Sunday … 6 = Saturday. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export type ClockTime = `${number}:${number}`;

export interface OpeningHours {
  readonly open: ClockTime;
  /** Latest sensible arrival: last entry, or an hour before closing where none is published. */
  readonly lastEntry: ClockTime;
  /** Last entry in Ramadan, when hours are shorter. */
  readonly ramadanLastEntry?: ClockTime;
  readonly closedOn?: readonly Weekday[];
  /** Different last entry on some weekdays. */
  readonly lastEntryOn?: Partial<Record<Weekday, ClockTime>>;
  /** What the reader sees. */
  readonly label: string;
  readonly source: { readonly label: string; readonly url: string };
  readonly confidence: Confidence;
  readonly asOf: YearMonth;
}

/** Landmarks with a 3D model on /landmarks. */
export type ModelId = 'pharos' | 'qaitbay' | 'pillar' | 'theatre' | 'mursi' | 'stanley' | 'library';

export interface Place {
  readonly id: string;
  readonly name: string;
  /** For labels on the map, where the full name is too long. */
  readonly short?: string;
  readonly nameAr?: string;
  readonly kind: PlaceKind;
  readonly area: Area;
  /** [longitude, latitude] */
  readonly at: readonly [number, number];
  /** Name of the entry in visitData.ts that holds the photo and description. */
  readonly sight?: string;
  readonly blurb?: string;
  /** Only places with a visit length can go into a trip plan. */
  readonly minutes?: number;
  readonly interests?: readonly Interest[];
  /** 1–3: how strongly the planner favours it for a first visit. */
  readonly weight?: 1 | 2 | 3;
  readonly hours?: OpeningHours;
  /** One practical line for the visitor. */
  readonly tip?: string;
  readonly model?: ModelId;
}

const MONUMENTS = 'Egyptian ministry of tourism and antiquities';

export const places: readonly Place[] = [
  // ---- Landmarks -----------------------------------------------------------
  {
    id: 'qaitbay', name: 'Citadel of Qaitbay', short: 'Qaitbay Citadel', nameAr: 'قلعة قايتباي', kind: 'sight', area: 'anfushi',
    at: [29.8854, 31.21375], sight: 'Citadel of Qaitbay', minutes: 75, interests: ['ancient', 'sea', 'family'], weight: 3, model: 'qaitbay',
    hours: {
      open: '09:00', lastEntry: '17:00', ramadanLastEntry: '15:00',
      label: 'Daily from 09:00. Last entry 17:00 in winter, 19:00 in summer, 15:00 in Ramadan.',
      source: { label: `${MONUMENTS}, Citadel of Qaitbay`, url: 'https://egymonuments.com/details/CitadelofQaitbay' },
      confidence: 'Official', asOf: '2026-12',
    },
    tip: 'Windy even in summer. The walk along the breakwater gives the best view back to the city.',
  },
  {
    id: 'catacombs', name: 'Catacombs of Kom el Shoqafa', short: 'Catacombs', nameAr: 'مقابر كوم الشقافة', kind: 'sight', area: 'karmouz',
    at: [29.89304, 31.17854], sight: 'Catacombs of Kom el Shoqafa', minutes: 60, interests: ['ancient'], weight: 3,
    hours: {
      open: '09:00', lastEntry: '16:00', ramadanLastEntry: '15:00',
      label: 'Daily from 09:00. Last entry 16:00, or 15:00 in Ramadan.',
      source: { label: `${MONUMENTS}, Kom el Shoqafa`, url: 'https://egymonuments.com/locations/details/KomelShoqafaCatacombs' },
      confidence: 'Official', asOf: '2026-12',
    },
    tip: 'The way in is a spiral stair cut deep into the rock, so it is hard for anyone who finds steps difficult.',
  },
  {
    id: 'pillar', name: "Pompey's Pillar and the Serapeum", short: "Pompey's Pillar", nameAr: 'عمود السواري والسرابيوم', kind: 'sight', area: 'karmouz',
    at: [29.89631, 31.18217], sight: "Pompey's Pillar", minutes: 45, interests: ['ancient'], weight: 2, model: 'pillar',
    hours: {
      open: '09:00', lastEntry: '16:00', ramadanLastEntry: '15:00',
      label: 'Daily from 09:00. Last entry 16:00, or 15:00 in Ramadan.',
      source: { label: `${MONUMENTS}, Serapeum of Alexandria`, url: 'https://egymonuments.com/details/SerapeumofAlexandria' },
      confidence: 'Official', asOf: '2026-12',
    },
    tip: 'Little shade. It is a short ride from the catacombs, so see them together.',
  },
  {
    id: 'theatre', name: 'Roman Theatre, Kom el-Dikka', short: 'Roman Theatre', nameAr: 'المسرح الروماني بكوم الدكة', kind: 'sight', area: 'downtown',
    at: [29.90405, 31.19464], sight: 'Roman Theatre', minutes: 60, interests: ['ancient'], weight: 3, model: 'theatre',
    hours: {
      open: '09:00', lastEntry: '16:00', ramadanLastEntry: '15:00',
      label: 'Daily from 09:00. Last entry 16:00, or 15:00 in Ramadan.',
      source: { label: `${MONUMENTS}, Roman Amphitheatre`, url: 'https://egymonuments.com/details/RomanAmphitheatre' },
      confidence: 'Official', asOf: '2026-12',
    },
    tip: 'Look for the Villa of the Birds mosaics in the same site.',
  },
  {
    id: 'stanley-bridge', name: 'Stanley Bridge', nameAr: 'كوبري ستانلي', kind: 'sight', area: 'stanley',
    at: [29.94861, 31.23500], sight: 'Stanley Bridge', minutes: 40, interests: ['sea', 'city', 'family'], weight: 2, model: 'stanley',
    tip: 'Open at all hours. Late afternoon light falls on the towers and the bay.',
  },
  {
    id: 'ras-el-tin', name: 'Ras El-Tin Palace', nameAr: 'قصر رأس التين', kind: 'sight', area: 'anfushi',
    at: [29.86829, 31.20012], sight: 'Ras El-Tin Palace',
    tip: 'Closed to visitors. You can only see it from outside.',
  },
  {
    id: 'saad-zaghloul', name: 'Saad Zaghloul Square', nameAr: 'ميدان سعد زغلول', kind: 'sight', area: 'downtown',
    at: [29.8994, 31.20091], blurb: 'The seafront square by Raml Station, with the statue of Saad Zaghloul and the old cafés and hotels around it.',
    minutes: 30, interests: ['city'], weight: 1,
  },
  // ---- Museums ---------------------------------------------------------------
  {
    id: 'library', name: 'Bibliotheca Alexandrina', short: 'Library', nameAr: 'مكتبة الإسكندرية', kind: 'museum', area: 'shatby',
    at: [29.90896, 31.20866], sight: 'Bibliotheca Alexandrina', minutes: 120, interests: ['museums', 'city', 'family'], weight: 3, model: 'library',
    hours: {
      open: '10:00', lastEntry: '16:00', closedOn: [5], lastEntryOn: { 0: '12:30', 6: '12:30' },
      label: 'Closed on Friday. Monday to Thursday from 10:00; Saturday and perhaps Sunday only until 14:00. Guides differ, so check before you go.',
      source: { label: 'Ithaka, visitor guide to the library, July 2026', url: 'https://ithakaworld.com/2026/07/06/bibliotheca-alexandrina-visitors-guide/' },
      confidence: 'Reported', asOf: '2026-12',
    },
    tip: 'The planetarium and the museums inside have their own times and tickets.',
  },
  {
    id: 'planetarium', name: 'Planetarium Science Center', short: 'Planetarium', nameAr: 'مركز القبة السماوية العلمي', kind: 'museum', area: 'shatby',
    at: [29.90814, 31.20897], sight: 'Planetarium Science Center', minutes: 45, interests: ['family'], weight: 1,
    hours: {
      open: '10:00', lastEntry: '15:00', closedOn: [5], lastEntryOn: { 0: '12:30', 6: '12:30' },
      label: 'Shows run at set times that change each month. Check the schedule first.',
      source: { label: 'Planetarium schedule, Bibliotheca Alexandrina', url: 'https://www.bibalex.org/psc/PlanYourVisit/PlanetariumSchedule.aspx' },
      confidence: 'Reported', asOf: '2026-12',
    },
  },
  {
    id: 'national-museum', name: 'Alexandria National Museum', short: 'National Museum', nameAr: 'متحف الإسكندرية القومي', kind: 'museum', area: 'downtown',
    at: [29.91315, 31.20111], sight: 'Alexandria National Museum', minutes: 75, interests: ['museums', 'ancient'], weight: 3,
    hours: {
      open: '09:00', lastEntry: '16:00', ramadanLastEntry: '14:00',
      label: 'Daily 09:00–17:00, ticket window until 16:00. Ramadan 09:00–15:00.',
      source: { label: `${MONUMENTS}, Alexandria National Museum`, url: 'https://egymonuments.gov.eg/en/museums/alexandria-national-museum' },
      confidence: 'Official', asOf: '2026-12',
    },
  },
  {
    id: 'graeco-roman', name: 'Graeco-Roman Museum', nameAr: 'المتحف اليوناني الروماني', kind: 'museum', area: 'downtown',
    at: [29.90687, 31.19926], sight: 'Graeco-Roman Museum', minutes: 105, interests: ['museums', 'ancient'], weight: 3,
    hours: {
      open: '09:00', lastEntry: '15:00', ramadanLastEntry: '14:00',
      label: 'Open daily from 09:00. Official pages give different closing times, so arrive by 15:00.',
      source: { label: `${MONUMENTS}, Graeco-Roman Museum`, url: 'https://egymonuments.gov.eg/en/museums/graeco-roman-museum' },
      confidence: 'Official', asOf: '2026-12',
    },
  },
  {
    id: 'jewelry-museum', name: 'Royal Jewelry Museum', nameAr: 'متحف المجوهرات الملكية', kind: 'museum', area: 'stanley',
    at: [29.96313, 31.24079], sight: 'Royal Jewelry Museum', minutes: 60, interests: ['museums'], weight: 2,
    hours: {
      open: '09:00', lastEntry: '16:00', ramadanLastEntry: '14:00',
      label: 'Daily 09:00–17:00, ticket window until 16:00. Ramadan 09:00–15:00.',
      source: { label: `${MONUMENTS}, Royal Jewelry Museum`, url: 'https://egymonuments.gov.eg/en/museums/royal-jewelry-museum' },
      confidence: 'Official', asOf: '2026-12',
    },
  },
  {
    id: 'cavafy', name: 'Cavafy Museum', nameAr: 'متحف كفافيس', kind: 'museum', area: 'downtown',
    at: [29.90123, 31.19761], sight: 'Cavafy Museum', minutes: 40, interests: ['museums', 'city'], weight: 2,
    hours: {
      open: '10:00', lastEntry: '16:00', closedOn: [1],
      label: 'Tuesday to Sunday 10:00–17:00. Closed on Monday.',
      source: { label: "Onassis Foundation, Cavafy's house in Alexandria", url: 'https://www.onassis.org/initiatives/cavafy-archive/cavafys-house-in-alexandria' },
      confidence: 'Reported', asOf: '2026-12',
    },
    tip: 'A flat on the second floor of a side street. Ring if the door is closed.',
  },
  {
    id: 'fine-arts', name: 'Museum of Fine Arts', nameAr: 'متحف الفنون الجميلة', kind: 'museum', area: 'downtown',
    at: [29.9135, 31.19509], sight: 'Museum of Fine Arts', minutes: 45, interests: ['museums'], weight: 1,
    hours: {
      open: '10:00', lastEntry: '15:00', closedOn: [1, 5],
      label: 'Summer 09:00–18:00, closed on Monday. Winter hours are shorter, with Friday closed too.',
      source: { label: 'Youm7, museum hours, June 2026', url: 'https://www.youm7.com/story/2026/6/4/الفنون-التشكيلية-يعلن-مواعيد-العمل-الصيفية-والخريطة-التحديثية-للمتاحف/7437546' },
      confidence: 'Reported', asOf: '2026-12',
    },
  },
  {
    id: 'mahmoud-said', name: 'Mahmoud Said Museum', nameAr: 'متحف محمود سعيد', kind: 'museum', area: 'stanley',
    at: [29.96958, 31.24445], blurb: 'The villa of the painter Mahmoud Said (1897–1964), hung with his work and that of other Alexandrian artists.',
    tip: 'Partly under renovation in June 2026, and published hours differ. Ask before you go.',
  },
  // ---- Faith -----------------------------------------------------------------
  {
    id: 'mursi', name: 'El-Mursi Abul-Abbas Mosque', short: 'El-Mursi Mosque', nameAr: 'مسجد أبي العباس المرسي', kind: 'faith', area: 'anfushi',
    at: [29.88225, 31.20566], sight: 'El-Mursi Abul-Abbas Mosque', minutes: 30, interests: ['faith', 'city'], weight: 2, model: 'mursi',
    tip: 'Go between prayers and avoid Friday midday. Dress modestly, cover hair (women) and leave shoes at the door.',
  },
  {
    id: 'st-mark', name: "St. Mark's Cathedral", short: "St. Mark's", nameAr: 'الكاتدرائية المرقسية', kind: 'faith', area: 'downtown',
    at: [29.8994, 31.19829], sight: "St. Mark's Cathedral", minutes: 30, interests: ['faith'], weight: 1,
    tip: 'Visit outside services and dress modestly.',
  },
  {
    id: 'synagogue', name: 'Eliyahu Hanavi Synagogue', short: 'Synagogue', nameAr: 'معبد إلياهو هانبي', kind: 'faith', area: 'downtown',
    at: [29.90028, 31.19889], sight: 'Eliyahu Hanavi Synagogue',
    tip: 'No reliable public timetable. Arrange a visit in advance, and carry your passport for the security check.',
  },
  // ---- Sea and gardens -------------------------------------------------------
  {
    id: 'montaza', name: 'Montaza Palace gardens', short: 'Montaza', nameAr: 'حدائق المنتزه', kind: 'sea', area: 'montaza',
    at: [30.01779, 31.28761], sight: 'Montaza Palace', minutes: 105, interests: ['sea', 'family', 'city'], weight: 3,
    hours: {
      open: '08:00', lastEntry: '21:00',
      label: 'Gardens open daily 08:00–23:00. The palace itself is not confirmed open.',
      source: { label: 'Youm7, garden hours, May 2026', url: 'https://www.youm7.com/story/2026/5/27/مواعيد-وأسعار-الحدائق-بالإسكندرية-خلال-عيد-الأضحى-المبارك-تبدأ-من/7429011' },
      confidence: 'Reported', asOf: '2026-05',
    },
    tip: 'Large and mostly flat. Allow time to walk to the lighthouse and the coves.',
  },
  {
    id: 'stanley-beach', name: 'Stanley Beach', nameAr: 'شاطئ ستانلي', kind: 'sea', area: 'stanley',
    at: [29.94902, 31.23481], blurb: 'A small curved bay below Stanley Bridge, lined with tiers of beach cabins.',
    minutes: 60, interests: ['sea', 'family'], weight: 1,
  },
  {
    id: 'maamoura-beach', name: 'Maamoura Beach', nameAr: 'شاطئ المعمورة', kind: 'sea', area: 'montaza',
    at: [30.03039, 31.29114], blurb: 'A long bay just east of Montaza, inside a gated resort district. Expect an entry fee.',
    minutes: 120, interests: ['sea', 'family'], weight: 2,
  },
  {
    id: 'miami-beach', name: 'Miami Beach', nameAr: 'شاطئ ميامي', kind: 'sea', area: 'sidibishr',
    at: [29.99107, 31.27057], blurb: 'A busy city beach in the east, opposite a small island.',
  },
  {
    id: 'sidi-bishr-beach', name: 'Sidi Bishr Beach', nameAr: 'شاطئ سيدي بشر', kind: 'sea', area: 'sidibishr',
    at: [29.98542, 31.2651], blurb: 'A long public beach on the eastern Corniche. Very crowded in July and August.',
  },
  {
    id: 'gleem-beach', name: 'Gleem Beach', nameAr: 'شاطئ جليم', kind: 'sea', area: 'stanley',
    at: [29.95871, 31.24141], blurb: 'A sandy stretch of the Corniche with cafés behind it, near the Royal Jewelry Museum.',
  },
  {
    id: 'antoniadis', name: 'Antoniadis Garden', nameAr: 'حدائق أنطونيادس', kind: 'sea', area: 'smouha',
    at: [29.94766, 31.20337], blurb: 'A 19th-century estate garden with classical statues, laid out for a Greek merchant family and now a public park.',
    minutes: 60, interests: ['sea', 'family'], weight: 1,
    hours: {
      open: '09:00', lastEntry: '18:00',
      label: 'Reported open 08:00–22:00 over the May 2026 holiday. Check for other seasons.',
      source: { label: 'Youm7, garden hours, May 2026', url: 'https://www.youm7.com/story/2026/5/27/مواعيد-وأسعار-الحدائق-بالإسكندرية-خلال-عيد-الأضحى-المبارك-تبدأ-من/7429011' },
      confidence: 'Reported', asOf: '2026-05',
    },
  },
  // ---- Food ------------------------------------------------------------------
  {
    id: 'mohamed-ahmed', name: 'Foul Mohamed Ahmed', nameAr: 'فول محمد أحمد', kind: 'food', area: 'downtown',
    at: [29.90061, 31.20016], blurb: 'Legendary fuul and falafel.',
  },
  {
    id: 'trianon', name: 'Trianon', nameAr: 'تريانون', kind: 'food', area: 'downtown',
    at: [29.90049, 31.20076], blurb: 'Historic café and pastry shop at Raml Station, reportedly from 1905.',
  },
  {
    id: 'athineos', name: 'Athineos', nameAr: 'أتينيوس', kind: 'food', area: 'downtown',
    at: [29.90106, 31.20207], blurb: 'An old Greek café and restaurant on the Corniche by Raml Station.',
  },
  {
    id: 'chez-gaby', name: 'Chez Gaby', kind: 'food', area: 'downtown',
    at: [29.90239, 31.19699], blurb: 'Cosy family-run Italian taverna downtown.',
  },
  {
    id: 'fish-market', name: 'Fish Market', nameAr: 'سوق السمك', kind: 'food', area: 'anfushi',
    at: [29.88548, 31.20507], blurb: 'Seafood priced by weight, with harbour views near Qaitbay.',
  },
  {
    id: 'white-and-blue', name: 'White and Blue (Greek Club)', short: 'Greek Club', nameAr: 'النادي البحري اليوناني', kind: 'food', area: 'anfushi',
    at: [29.8837, 31.21218], blurb: 'Seafood and Greek dishes on a terrace over the Eastern Harbour.',
  },
  {
    id: 'swesra', name: 'Alban Swesra', nameAr: 'ألبان سويسرا', kind: 'food', area: 'shatby',
    at: [29.92239, 31.21415], blurb: 'Small, busy spot famous for melted cheese dishes.',
  },
  {
    id: 'san-giovanni', name: 'San Giovanni', nameAr: 'سان جيوفاني', kind: 'food', area: 'stanley',
    at: [29.94779, 31.23402], blurb: 'Hotel restaurant by the sea at Stanley.',
  },
  {
    id: 'balbaa', name: 'Balbaa Village', nameAr: 'قرية بلبع', kind: 'food', area: 'sidibishr',
    at: [29.99037, 31.2553], blurb: 'Huge meat and seafood feasts, in Sidi Bishr.',
  },
  // ---- Markets and shops -------------------------------------------------------
  {
    id: 'french-market', name: 'Souq El-Faransawy (French Market)', short: 'French Market', nameAr: 'السوق الفرنسي', kind: 'market', area: 'downtown',
    at: [29.89492, 31.19865], blurb: 'Crowded lanes of cloth, household goods and food in Mansheya, a short walk from the old antiques streets of Attarin.',
    minutes: 45, interests: ['city'], weight: 1,
  },
  {
    id: 'fish-auction', name: 'Anfushi fish market', nameAr: 'حلقة السمك بالأنفوشي', kind: 'market', area: 'anfushi',
    at: [29.88029, 31.21027], blurb: 'The fish market near the boatyards of Anfushi. Best early in the morning.',
    minutes: 25, interests: ['city'], weight: 1,
  },
  {
    id: 'san-stefano', name: 'San Stefano Grand Plaza', short: 'San Stefano', nameAr: 'سان ستيفانو', kind: 'market', area: 'stanley',
    at: [29.96678, 31.24548], blurb: 'Large seafront mall with a cinema and food court, beside the Four Seasons.',
  },
  {
    id: 'city-centre', name: 'City Centre Alexandria', nameAr: 'سيتي سنتر الإسكندرية', kind: 'market', area: 'smouha',
    at: [29.9318, 31.16801], blurb: 'Large mall and hypermarket at the start of the Desert Road.',
  },
  // ---- Hotels ----------------------------------------------------------------
  { id: 'cecil', name: 'Steigenberger Cecil', nameAr: 'فندق سيسيل', kind: 'stay', area: 'downtown', at: [29.89843, 31.20071], blurb: 'Grand 1929 hotel on Saad Zaghloul Square.' },
  { id: 'metropole', name: 'Le Metropole', nameAr: 'فندق متروبول', kind: 'stay', area: 'downtown', at: [29.90032, 31.20079], blurb: 'Heritage hotel from 1902 near the Corniche, run by Paradise Inn.' },
  { id: 'windsor', name: 'Windsor Palace', nameAr: 'فندق وندسور', kind: 'stay', area: 'downtown', at: [29.89688, 31.20047], blurb: 'Heritage hotel from 1906 near Raml Station, run by Paradise Inn.' },
  { id: 'triomphe', name: 'Triomphe Hostel', nameAr: 'فندق النصر', kind: 'stay', area: 'downtown', at: [29.89824, 31.20028], blurb: 'Simple hostel near Raml Station.' },
  { id: 'ithaka', name: 'Ithaka Hostel', kind: 'stay', area: 'downtown', at: [29.89559, 31.20019], blurb: 'Hostel in central Raml.' },
  { id: 'four-seasons', name: 'Four Seasons San Stefano', nameAr: 'فور سيزونز سان ستيفانو', kind: 'stay', area: 'stanley', at: [29.96618, 31.24574], blurb: 'Upscale seafront hotel with a private beach.' },
  { id: 'hilton-corniche', name: 'Hilton Alexandria Corniche', nameAr: 'هيلتون الكورنيش', kind: 'stay', area: 'sidibishr', at: [29.98359, 31.26164], blurb: 'On the Corniche in Sidi Bishr, facing the sea.' },
  { id: 'hilton-green-plaza', name: 'Hilton Alexandria Green Plaza', nameAr: 'هيلتون جرين بلازا', kind: 'stay', area: 'smouha', at: [29.9654, 31.20664], blurb: 'Business hotel connected to a large mall in Smouha.' },
  { id: 'helnan-palestine', name: 'Helnan Royal Palestine', nameAr: 'هلنان فلسطين', kind: 'stay', area: 'montaza', at: [30.01786, 31.28834], blurb: 'In the grounds of Montaza Palace.' },
  // ---- Stations --------------------------------------------------------------
  { id: 'misr-station', name: 'Misr Station', nameAr: 'محطة مصر', kind: 'transport', area: 'downtown', at: [29.90676, 31.19336], blurb: 'The main railway station, a short walk from the Roman Theatre. Trains from Cairo end here.' },
  { id: 'sidi-gaber', name: 'Sidi Gaber Station', nameAr: 'محطة سيدي جابر', kind: 'transport', area: 'stanley', at: [29.94246, 31.21899], blurb: 'The stop before Misr Station. Better for Stanley, San Stefano and the eastern beaches.' },
];

export const placeById: ReadonlyMap<string, Place> = new Map(places.map((p) => [p.id, p]));

const attractions: ReadonlyMap<string, Attraction> = new Map(
  attractionCategories.flatMap((c) => c.items.map((a) => [a.name, a] as const)),
);

/** The matching visitData entry (photo, description, source), if there is one. */
export const attractionOf = (place: Place): Attraction | undefined =>
  place.sight ? attractions.get(place.sight) : undefined;

export const describe = (place: Place): string => place.blurb ?? attractionOf(place)?.desc ?? '';

/** Places the planner can use. */
export const plannable: readonly Place[] = places.filter((p) => p.minutes);
