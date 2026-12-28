import type { ReactNode, RefObject } from 'react';
import type { MapState } from './useBaseMap';

/** The box around a map, with its loading, failure and outline-only messages. */
export default function MapFrame({
  container,
  state,
  children,
  className = '',
}: {
  container: RefObject<HTMLDivElement | null>;
  state: MapState;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`relative isolate overflow-hidden rounded-lg bg-sea-mist outline outline-1 -outline-offset-1 outline-ink/10 ${className}`}>
      <div ref={container} className="h-full w-full" />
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
        <p role="status" className="absolute left-3 top-3 max-w-[16rem] rounded-md bg-white/95 px-3 py-2 text-sm text-ink-soft">
          Streets didn't load, so this shows district outlines only.
        </p>
      )}
      {children}
    </div>
  );
}
