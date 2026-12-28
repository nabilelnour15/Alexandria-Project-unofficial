/**
 * Hex values of the "Pharos & Papyrus" palette, for places that cannot read
 * CSS variables or Tailwind classes (recharts props, map styles, 3D materials).
 * Keep in sync with the channels in src/index.css.
 */
export const palette = {
  sea: '#0B3C5D',
  seaMist: '#E3ECF2',
  ink: '#0E1A24',
  inkSoft: '#4A5866',
  limestone: '#E8DFCC',
  gold: '#C49A3A',
  terracotta: '#A44A2F',
  seaglass: '#5FA8A0',
} as const;

/** Map surfaces, lighter relatives of the palette so markers stay the strongest thing on the map. */
export const mapPalette = {
  land: '#F6F4EE',
  water: '#C3D8E5',
  green: '#DDE8DC',
} as const;

/** The visitor map: deep sea and warm land, so the shape of the bay stands out. */
export const cityPalette = {
  land: '#F0E6D2',
  water: '#1F6382',
  shallow: '#5FA8A0',
  green: '#CBD6AE',
  road: '#FFFDF8',
  roadEdge: '#D8C9A9',
  block: '#E6D9BF',
  blockTall: '#D9C7A2',
  sky: '#7FB2CC',
  horizon: '#F3E3C4',
} as const;

/** One-hue scale for magnitude, light to dark. */
export const seaRamp = ['#DCE8F0', '#A9C6D9', '#6E9DBC', '#35719A', '#0B3C5D'] as const;
