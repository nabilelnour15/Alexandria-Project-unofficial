import type { ModelId } from '@/data/placesData';

/** Side by side: where each stands (x, z), how high its name goes, and how far to the side. */
export const lineUp: Record<ModelId, readonly [number, number, number, number]> = {
  pharos: [-120, 30, 110, 0],
  mursi: [-48, 30, 47, 8],
  qaitbay: [20, 36, 24, 0],
  theatre: [64, 44, 11, 0],
  pillar: [100, 44, 27, 0],
  library: [160, -90, 36, 10],
  stanley: [-50, -170, 28, 70],
};
