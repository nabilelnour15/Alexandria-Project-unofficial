import type { ModelId } from './placesData';

/**
 * The 3D landmarks on /landmarks. Every size in `sizes` comes from the linked
 * source and is what components/landmarks/models/ is built to; `guessed`
 * says plainly what had to be judged from photographs instead.
 */
export interface CameraView {
  /** The point looked at, in metres; y is up. */
  readonly look: readonly [number, number, number];
  readonly distance: number;
  /** Degrees around the model (0 = from the front) and above the horizon. */
  readonly around: number;
  readonly above: number;
}

export interface LandmarkModel {
  readonly id: ModelId;
  readonly name: string;
  /** For buttons and labels. */
  readonly short: string;
  readonly nameAr: string;
  readonly summary: string;
  /** "What you see" label over the model. */
  readonly status: 'Simplified model' | 'Reconstruction of a lost building';
  readonly guessed: string;
  /** Height shown in the comparison. */
  readonly height: string;
  readonly sizes: readonly { readonly label: string; readonly value: string }[];
  readonly sources: readonly { readonly label: string; readonly url: string }[];
  readonly photo: { readonly src: string; readonly alt: string };
  readonly view: CameraView;
  readonly parts: readonly { readonly name: string; readonly text: string; readonly view: CameraView }[];
}

export const landmarkModels: readonly LandmarkModel[] = [
  {
    id: 'qaitbay',
    name: 'Citadel of Qaitbay',
    short: 'Qaitbay',
    nameAr: 'قلعة قايتباي',
    summary:
      'Sultan Qaitbay built this fort in 1477–1479 to guard the harbour, on the ruins of the Pharos lighthouse.',
    status: 'Simplified model',
    guessed: 'The outline and height of the outer walls, the turrets, the building on the roof, the windows and the rocks are judged from photographs.',
    height: '17 m',
    sizes: [
      { label: 'Main tower', value: '30 × 30 m, 17 m high' },
      { label: 'Floors', value: 'Three' },
      { label: 'Whole fort', value: 'About 17,550 m²' },
    ],
    sources: [
      { label: 'Museum With No Frontiers: Fort of Qaytbay', url: 'https://islamicart.museumwnf.org/database_item.php?id=monument;ISL;eg;Mon01;10;en' },
      { label: 'Ministry of Tourism and Antiquities: Qaitbay Fort', url: 'https://egymonuments.gov.eg/monuments/qaitbay-fort/' },
    ],
    photo: { src: '/images/citadel.jpg', alt: 'The Citadel of Qaitbay from the air, surrounded by the sea' },
    view: { look: [0, 5, 0], distance: 235, around: 32, above: 24 },
    parts: [
      { name: 'Main tower', text: 'Three floors inside a square of 30 metres, with a mosque on the ground floor.', view: { look: [0, 9, -8], distance: 78, around: 28, above: 16 } },
      { name: 'Corner turrets', text: 'A round turret stands at each of the four corners.', view: { look: [15, 14, 7], distance: 40, around: 48, above: 14 } },
      { name: 'Outer walls', text: 'The walls ring the whole headland. Visitors can walk along the seaward side.', view: { look: [0, 4, 45], distance: 95, around: -35, above: 20 } },
    ],
  },
  {
    id: 'pharos',
    name: 'Pharos lighthouse',
    short: 'Pharos',
    nameAr: 'منارة الإسكندرية',
    summary:
      'One of the Seven Wonders of the ancient world. Earthquakes brought it down, and part of its stone lies on the seabed beside the citadel.',
    status: 'Reconstruction of a lost building',
    guessed:
      'Nobody knows exactly how it looked. The model is 110 m high, within the published range, and the height of each stage, the windows, the fire, the statue and the walled court are guesses.',
    height: '103–118 m, estimated',
    sizes: [
      { label: 'Height', value: '103–118 m, estimated (100–140 m in other works)' },
      { label: 'Square base', value: '30 × 30 m' },
      { label: 'Eight-sided stage', value: '16.4 m wide' },
      { label: 'Round stage', value: '8.7 m wide' },
    ],
    sources: [
      { label: 'Wikipedia: Lighthouse of Alexandria', url: 'https://en.wikipedia.org/wiki/Lighthouse_of_Alexandria' },
      { label: 'World History Encyclopedia: Lighthouse of Alexandria', url: 'https://www.worldhistory.org/Lighthouse_of_Alexandria/' },
    ],
    photo: { src: '/images/lighthouse.jpg', alt: 'An old engraving imagining the Pharos lighthouse with a fire burning at its top' },
    view: { look: [0, 51, 0], distance: 235, around: 32, above: 8 },
    parts: [
      { name: 'Square stage', text: 'The widest and lowest part, on a base 30 metres across.', view: { look: [0, 32, 0], distance: 120, around: 35, above: 6 } },
      { name: 'Eight-sided stage', text: 'Narrower, at 16.4 metres across.', view: { look: [0, 73, 0], distance: 72, around: 30, above: 10 } },
      { name: 'Round stage and light', text: 'A round tower 8.7 metres across, with the light at the top.', view: { look: [0, 98, 0], distance: 50, around: 25, above: 6 } },
    ],
  },
  {
    id: 'pillar',
    name: "Pompey's Pillar",
    short: 'Pompey\'s Pillar',
    nameAr: 'عمود السواري',
    summary:
      'A single granite column raised for the emperor Diocletian around AD 298, in what was the great temple of Serapis. Pompey had nothing to do with it.',
    status: 'Simplified model',
    guessed: 'The base, the carved capital and the sphinx are judged from photographs. The ruins, palms and blocks of flats around them only suggest the setting.',
    height: '26.85 m',
    sizes: [
      { label: 'Height', value: '26.85 m' },
      { label: 'Shaft', value: '20.46 m, cut from one stone' },
      { label: 'Width at the foot', value: '2.71 m' },
    ],
    sources: [{ label: "Wikipedia: Pompey's Pillar", url: 'https://en.wikipedia.org/wiki/Pompey%27s_Pillar' }],
    photo: { src: '/images/Serapeum-of-Alexandria.jpg', alt: "Pompey's Pillar with a sphinx on a plinth beside it" },
    view: { look: [2.5, 13, 0], distance: 64, around: 18, above: 6 },
    parts: [
      { name: 'Capital', text: 'The carved top is Corinthian in style.', view: { look: [0, 25, 0], distance: 14, around: 30, above: -8 } },
      { name: 'Shaft', text: 'One block of granite more than 20 metres long, from the quarries at Aswan.', view: { look: [0, 13, 0], distance: 34, around: -20, above: 2 } },
      { name: 'Sphinx', text: 'Granite sphinxes stand near the column.', view: { look: [11, 3, 1], distance: 17, around: 35, above: 12 } },
    ],
  },
  {
    id: 'theatre',
    name: 'Roman Theatre, Kom el-Dikka',
    short: 'Roman Theatre',
    nameAr: 'المسرح الروماني بكوم الدكة',
    summary:
      'A small theatre with marble seats, found in the 1960s under a hill in the middle of the city.',
    status: 'Simplified model',
    guessed: 'The height of the rows, the outer wall, the floor and the columns that still stand are judged from photographs. The flats behind only suggest the city.',
    height: 'About 7 m, judged from photographs',
    sizes: [
      { label: 'Width', value: 'About 33 m' },
      { label: 'Rows of seats', value: '13, in white marble' },
      { label: 'Audience', value: '700–800 people' },
    ],
    sources: [
      { label: 'Ancient Theatres: Alexandria', url: 'https://ancienttheatrescom.wpcomstaging.com/theatre/alexandria-modern-alexandria' },
      { label: 'Ministry of Tourism and Antiquities: Kom el-Dikka', url: 'https://egymonuments.gov.eg/en/archaeological-sites/kom-el-dikka' },
    ],
    photo: { src: '/images/Ancient-Roman-theater-alexandria.jpg', alt: 'Curved rows of marble seats at the Roman theatre of Kom el-Dikka' },
    view: { look: [0, 2, 0], distance: 58, around: 14, above: 32 },
    parts: [
      { name: 'Marble rows', text: 'Thirteen rows curve round in a horseshoe.', view: { look: [-7, 3, -6], distance: 26, around: 40, above: 24 } },
      { name: 'Stage floor', text: 'The small round floor in the middle.', view: { look: [0, 0.5, 1], distance: 24, around: 0, above: 34 } },
      { name: 'Columns', text: 'A few columns still stand above the top row.', view: { look: [0, 6, -14], distance: 28, around: -14, above: 10 } },
    ],
  },
  {
    id: 'mursi',
    name: 'Abu al-Abbas al-Mursi Mosque',
    short: 'Al-Mursi Mosque',
    nameAr: 'مسجد أبي العباس المرسي',
    summary:
      'The city’s best-known mosque, rebuilt in the 1940s over the tomb of a 13th-century saint from Murcia in Spain.',
    status: 'Simplified model',
    guessed: 'The size of the domes, the entrance, the windows and all the carving are judged from photographs. The square and the flats behind only suggest the setting.',
    height: '73 m, the minaret',
    sizes: [
      { label: 'Minaret', value: 'About 73 m' },
      { label: 'Plan', value: 'Eight sides of 22 m' },
      { label: 'Main building', value: '23 m high' },
      { label: 'Domes', value: 'One large and four small' },
    ],
    sources: [
      { label: 'Wikipedia: Abu al-Abbas al-Mursi Mosque', url: 'https://en.wikipedia.org/wiki/Abu_al-Abbas_al-Mursi_Mosque' },
      { label: 'Islamic Architectural Heritage: Abu el-Abbas el-Mursi Mosque', url: 'https://www.islamicarchitecturalheritage.com/listings/abu-el-abbas-el-mursi-mosque' },
    ],
    photo: { src: '/images/Al-Mursi-Abu-Al-Abbas-Mosque-alexandria.jpg', alt: 'The entrance, domes and minaret of the Abu al-Abbas al-Mursi Mosque' },
    view: { look: [0, 33, 0], distance: 185, around: 24, above: 12 },
    parts: [
      { name: 'Minaret', text: 'It narrows in stages as it rises, from a square base to a round top.', view: { look: [-24, 50, 8], distance: 72, around: 10, above: 4 } },
      { name: 'Domes', text: 'Four smaller domes surround the large one.', view: { look: [0, 30, 0], distance: 82, around: 35, above: 34 } },
      { name: 'Entrance', text: 'A tall arched recess frames the door.', view: { look: [0, 11, 27], distance: 46, around: 8, above: 4 } },
    ],
  },
  {
    id: 'library',
    name: 'Bibliotheca Alexandrina',
    short: 'Library',
    nameAr: 'مكتبة الإسكندرية',
    summary:
      'The modern library, opened in 2002 near where the ancient one stood. Its round roof tips towards the sea like a rising sun.',
    status: 'Simplified model',
    guessed: 'The front, the raised wing, the roof grid, the pool and the planetarium are measured from published plans and photographs, so they are close but not exact. The conference centre, the square and the gardens are simplified. The carved signs are a selection placed by this site, not a copy of the wall.',
    height: '32 m',
    sizes: [
      { label: 'Width of the circle', value: '160 m' },
      { label: 'Highest point', value: '32 m' },
      { label: 'Below the ground', value: 'About 12 m' },
    ],
    sources: [{ label: 'Snøhetta, the architects: Bibliotheca Alexandrina', url: 'https://www.snohetta.com/projects/bibliotheca-alexandrina' }],
    photo: { src: '/images/Alexandria_Bibliotheca.jpg', alt: 'The curved granite wall of the Bibliotheca Alexandrina, carved with letters from many scripts' },
    view: { look: [24, 2, 12], distance: 280, around: 68, above: 30 },
    parts: [
      { name: 'Granite wall', text: 'Grey granite from Aswan, carved with letters from the world’s scripts. One end stands on columns.', view: { look: [62, 10, -34], distance: 82, around: 102, above: 6 } },
      { name: 'Glass front', text: 'A straight front cuts across the circle, with a footbridge along it.', view: { look: [47, 7, -8], distance: 96, around: 11, above: 7 } },
      { name: 'Tilted roof', text: 'Each raised window faces north, so daylight reaches the reading room without direct sun.', view: { look: [-8, 8, 5], distance: 150, around: 60, above: 44 } },
      { name: 'Below ground', text: 'On the side facing the sea, the roof dips below street level.', view: { look: [8, -4, 58], distance: 80, around: 78, above: 20 } },
      { name: 'Planetarium', text: 'A ribbed ball sits in a pit in the square.', view: { look: [57, 1, 102], distance: 62, around: 48, above: 20 } },
    ],
  },
  {
    id: 'stanley',
    name: 'Stanley Bridge',
    short: 'Stanley Bridge',
    nameAr: 'كوبري ستانلي',
    summary: 'It carries the seafront road across Stanley Bay, with a pair of towers near each end.',
    status: 'Simplified model',
    guessed: 'The four towers, the piers, the lamps and the height above the water are judged from photographs.',
    height: 'About 25 m, judged from photographs',
    sizes: [
      { label: 'Spans', value: 'Six, 46 m each' },
      { label: 'Length of the spans', value: '276 m' },
      { label: 'Width', value: '30 m' },
    ],
    sources: [{ label: 'ACE Moharram-Bakhoum, engineers: Stanley Bridge', url: 'https://ace-mb.com/acepm/project/stanley-bridge.html' }],
    photo: { src: '/images/Stanley-Bridge-alexandria.jpg', alt: 'Two of the towers of Stanley Bridge above the sea' },
    view: { look: [0, 4, 0], distance: 360, around: 34, above: 14 },
    parts: [
      { name: 'Towers', text: 'Each has an open gallery under a tiled roof, and an arch for people on foot.', view: { look: [92, 14, 0], distance: 72, around: 28, above: 8 } },
      { name: 'Spans', text: 'Six spans of 46 metres, deeper over the piers than in the middle.', view: { look: [0, 4, 15], distance: 85, around: -20, above: 4 } },
      { name: 'Road', text: 'The seafront road runs over it, with a pavement on each side.', view: { look: [30, 8, 0], distance: 75, around: 60, above: 22 } },
    ],
  },
];

export const landmarkModelById = new Map(landmarkModels.map((m) => [m.id, m]));
