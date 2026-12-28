import type { Map as MapLibre } from 'maplibre-gl';
import type { Place } from '@/data/placesData';

/** How much of a place there is room to show: photo and name, a name over its 3D model, a small photo or icon, or a dot. */
export type Level = 'photo' | 'name' | 'pin' | 'dot';

export const labelOf = (place: Place): string => place.short ?? place.name;
const labelWidth = (place: Place) => labelOf(place).length * 7.4 + 18;

type Box = readonly [left: number, top: number, right: number, bottom: number];
const meet = (a: Box, b: Box) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

/** Gives the most important places the room they need, and the rest whatever is left. */
export function arrange(
  map: MapLibre,
  places: readonly Place[],
  { selectedId, hasPhoto, tops }: { selectedId?: string; hasPhoto: (p: Place) => boolean; tops: ReadonlyMap<string, number> },
): Map<string, Level> {
  const { clientWidth: width, clientHeight: height } = map.getCanvas();
  const levels = new Map<string, Level>();
  const taken: Box[] = [];
  const rank = (p: Place) => (p.id === selectedId ? 100 : 0) + (tops.has(p.id) ? 10 : 0) + (p.weight ?? 0) * 2 + (hasPhoto(p) ? 3 : 0);
  const close = map.getZoom() >= 13.4;

  for (const place of [...places].sort((a, b) => rank(b) - rank(a))) {
    const { x, y } = map.project([place.at[0], place.at[1]]);
    if (x < -60 || y < -20 || x > width + 60 || y > height + 90) {
      levels.set(place.id, 'dot');
      continue;
    }
    const half = labelWidth(place) / 2;
    const top = tops.get(place.id);
    const options: (readonly [Level, Box])[] = [];
    if (top !== undefined) options.push(['name', [x - half, y - top - 34, x + half, y - top - 4]]);
    else if (hasPhoto(place) && (close || (place.weight ?? 0) >= 2 || place.id === selectedId)) {
      options.push(['photo', [x - Math.max(half, 27), y - 88, x + Math.max(half, 27), y + 4]]);
    }
    options.push(['pin', [x - 19, y - 19, x + 19, y + 19]]);
    const fits = options.find(([, box], i) => (place.id === selectedId && i === 0) || !taken.some((t) => meet(t, box)));
    levels.set(place.id, fits?.[0] ?? 'dot');
    if (fits) taken.push(fits[1]);
    // A model keeps other markers off its own picture.
    if (top !== undefined) taken.push([x - 20, y - top, x + 20, y + 8]);
  }
  return levels;
}
