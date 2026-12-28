import type { CSSProperties, ReactNode, RefObject } from 'react';
import type { MapState } from './useBaseMap';

/** The box around a map, with its loading, failure and outline-only messages. */
export default function MapFrame({
  container,
  state,
  children,
  className = '',
  covered = 0,
}: {
  container: RefObject<HTMLDivElement | null>;
  state: MapState;
  children?: ReactNode;
  className?: string;
  /** Pixels hidden behind a panel at the bottom, so the map's credits stay above it. */
  covered?: number;
}) {
  return (
    <div className={`relative isolate overflow-hidden bg-sea-mist [&_.maplibregl-canvas-container]:isolate [&_.maplibregl-ctrl-bottom-right]:bottom-[var(--covered)] ${className}`} style={{ '--covered': `${covered}px` } as CSSProperties}>
      <div ref={container} className="z-0 h-full w-full" />
      {state === 'loading' && (
        <p role="status" className="absolute inset-0 grid place-items-center text-sm font-semibold text-sea">
          Loading the map…
        </p>
      )}
      {state === 'failed' && (
        <p role="alert" className="absolute inset-0 grid place-items-center p-8 text-center text-ink-soft">
          The map can't be shown in this browser. Everything on it is in the list on this page.
        </p>
      )}
      {typeof state === 'object' && !state.streets && (
        <p role="status" className="absolute right-2.5 top-[8.25rem] z-[5] max-w-[15rem] rounded-md bg-white/95 px-3 py-2 text-sm text-ink-soft">
          Streets didn't load, so this shows district outlines only.
        </p>
      )}
      {children}
    </div>
  );
}
