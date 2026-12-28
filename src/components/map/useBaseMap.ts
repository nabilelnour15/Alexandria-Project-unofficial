import { useEffect, useRef, useState } from 'react';
import { createBaseMap, type BaseMap, type LngLatBox } from './baseMap';

export type MapState = BaseMap | 'loading' | 'failed';

/** Creates a map in the returned container ref and removes it on unmount. */
export function useBaseMap(bounds: LngLatBox, label: string) {
  const container = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<MapState>('loading');
  // The first bounds and label win; later camera moves go through the map itself.
  const [initial] = useState({ bounds, label });

  useEffect(() => {
    if (!container.current) return;
    const abort = new AbortController();
    createBaseMap(container.current, { ...initial, signal: abort.signal })
      .then(setState)
      .catch((error: unknown) => {
        if (abort.signal.aborted) return;
        console.error('Map failed to start', error);
        setState('failed');
      });
    return () => abort.abort();
  }, [initial]);

  return { container, state, base: typeof state === 'object' ? state : undefined };
}
