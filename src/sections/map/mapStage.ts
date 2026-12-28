import { createContext, useContext } from 'react';

/** How much of a phone screen the panel covers. On wider screens it is always open. */
export type Sheet = 'peek' | 'half' | 'full';

export interface MapStage {
  /** Where the map of the open tab is drawn, behind the panel. */
  readonly slot: HTMLElement | null;
  readonly wide: boolean;
  readonly sheet: Sheet;
  readonly setSheet: (sheet: Sheet) => void;
  /** Room the panel takes from the map, in pixels. */
  readonly padding: { readonly top: number; readonly right: number; readonly bottom: number; readonly left: number };
  readonly scrollToTop: () => void;
}

export const MapStageContext = createContext<MapStage | null>(null);

export const useMapStage = (): MapStage => {
  const stage = useContext(MapStageContext);
  if (!stage) throw new Error('useMapStage needs a MapStageContext');
  return stage;
};
