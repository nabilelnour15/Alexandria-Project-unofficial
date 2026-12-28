import { useEffect, useRef, useState } from 'react';
import { createBaseMap, type BaseMap, type MapOptions } from './baseMap';

export type MapState = BaseMap | 'loading' | 'failed';

/** Creates a map in the returned container ref and removes it on unmount. */
export function useBaseMap(options: MapOptions) {
  const container = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<MapState>('loading');
  // The first options win; later camera moves go through the map itself.
  const [initial] = useState(options);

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

  const base = typeof state === 'object' ? state : undefined;
  const map = base?.map;

  // When the browser takes the graphics away (often a phone short of memory) the map has no
  // style until they come back, and touching its layers then throws.
  const [styled, setStyled] = useState(1);
  useEffect(() => {
    if (!map) return;
    let count = 1;
    let gone = false;
    const lost = () => {
      gone = true;
      setStyled(0);
    };
    const back = () => {
      if (gone) setStyled(++count);
      gone = false;
    };
    map.on('webglcontextlost', lost);
    map.on('style.load', back);
    return () => {
      map.off('webglcontextlost', lost);
      map.off('style.load', back);
    };
  }, [map]);

  return {
    container,
    state,
    base,
    /** 0 while the map can't be drawn on, and a new number each time it can again. */
    styled,
  };
}
