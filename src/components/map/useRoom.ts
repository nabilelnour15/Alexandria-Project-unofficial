import { useEffect, useRef, type RefObject } from 'react';
import type { Map as MapLibre, PaddingOptions } from 'maplibre-gl';
import { reducedMotion } from '@/lib/motion';

/**
 * Keeps the middle of the view clear of the panels over the map. When they change size the
 * view shifts and nothing else: where the visitor has moved to stays. Camera moves pass the
 * returned padding along, so this waits for them to finish.
 */
export function useRoom(map: MapLibre | undefined, padding: PaddingOptions): RefObject<PaddingOptions> {
  const room = useRef(padding);
  useEffect(() => {
    room.current = padding;
    if (!map) return;
    let frame = 0;
    const later = () => {
      frame = requestAnimationFrame(apply);
    };
    const apply = () => {
      if (map.isMoving()) {
        map.once('moveend', later);
        return;
      }
      const now = map.getPadding();
      if ((['top', 'right', 'bottom', 'left'] as const).every((side) => now[side] === padding[side])) return;
      map.easeTo({ padding, duration: reducedMotion() ? 0 : 300 });
    };
    later();
    return () => {
      cancelAnimationFrame(frame);
      map.off('moveend', later);
    };
  }, [map, padding]);
  return room;
}
