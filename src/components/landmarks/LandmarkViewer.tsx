import { useEffect, useRef, useState, type RefObject } from 'react';
import { Maximize2, Minus, Pause, Play, Plus, RotateCcw, RotateCw, Sparkles } from 'lucide-react';
import { landmarkModels, type CameraView } from '@/data/landmarkModels';
import type { ModelId } from '@/data/placesData';
import { cn } from '@/lib/utils';
import { openStage, type Stage, type StageEvents, type TimeOfDay } from './engine/stage';
import { lineUp } from './models/lineUp';

const ALL_VIEW: CameraView = { look: [20, 32, -40], distance: 520, around: 3, above: 13 };
const STEP = 25;
const TIMES: readonly { readonly id: TimeOfDay; readonly label: string }[] = [
  { id: 'morning', label: 'Morning' },
  { id: 'midday', label: 'Midday' },
  { id: 'sunset', label: 'Sunset' },
];

const BUTTON = 'grid h-11 w-11 place-items-center rounded-md bg-white/95 text-ink shadow-sm transition-colors hover:text-sea';
const NO_RAYS = "The ray-traced view didn't start. This device may not support it.";
const CHOICE = 'min-h-11 px-3 text-sm font-semibold transition-colors';

/** Keeps each name above its landmark, moving a name up where it would cover another. */
const placeNames = (list: HTMLElement, box: HTMLElement, project: (x: number, y: number, z: number) => readonly [number, number]) => {
  const placed = [...(list.children as HTMLCollectionOf<HTMLElement>)].map((el) => {
    const [x, z, y, across] = lineUp[el.dataset.model as ModelId];
    const [px, bottom] = project(x + across, y + 6, z);
    const w = el.offsetWidth;
    return { el, w, left: Math.min(Math.max(4, box.clientWidth - w - 4), Math.max(4, px - w / 2)), bottom };
  });
  placed.sort((a, b) => b.bottom - a.bottom);
  placed.forEach((a, i) => {
    for (const b of placed.slice(0, i)) {
      const h = b.el.offsetHeight + 2;
      if (a.left < b.left + b.w + 2 && b.left < a.left + a.w + 2 && Math.abs(a.bottom - b.bottom) < h) a.bottom = b.bottom - h;
    }
    a.el.style.transform = `translate(${a.left}px, ${a.bottom - a.el.offsetHeight}px)`;
  });
};

export default function LandmarkViewer({ model, view, label, className = '' }: {
  model: ModelId | 'all';
  /** Where to look from; a new object moves the camera there. */
  view?: CameraView;
  label: string;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const names = useRef<HTMLUListElement>(null);
  const stage = useRef<Stage | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  // Still at first, because the picture sharpens while nothing moves.
  const [spinning, setSpinning] = useState(false);
  const [time, setTime] = useState<TimeOfDay>('morning');
  const [rays, setRays] = useState(false);
  const [progress, setProgress] = useState<number>();
  const [noRays, setNoRays] = useState(false);
  const home = model === 'all' ? ALL_VIEW : landmarkModels.find((m) => m.id === model)!.view;

  // One scene per model: the parent gives each its own key.
  useStage(box, names, stage, model, home, {
    onReady: () => setState('ready'),
    onFail: (error) => {
      console.warn('3D view unavailable', error);
      setState('failed');
    },
    onTouch: () => setSpinning(false),
    onRays: setProgress,
    onRaysFail: () => {
      setRays(false);
      setNoRays(true);
    },
  });

  useEffect(() => stage.current?.spin(spinning), [spinning]);
  useEffect(() => stage.current?.light(time), [time]);
  useEffect(() => stage.current?.rays(rays), [rays]);
  useEffect(() => {
    if (view) stage.current?.go(view);
  }, [view]);

  const act = (move: (s: Stage) => void) => () => {
    setSpinning(false);
    if (stage.current) move(stage.current);
  };
  const status = progress === undefined ? 'Preparing…' : progress < 1 ? `Sharpening, ${Math.floor(progress * 100)}%` : 'Finished';

  return (
    <div>
      <div className={cn('relative isolate overflow-hidden rounded-lg bg-sea-mist outline outline-1 -outline-offset-1 outline-ink/10', className)}>
        {state === 'failed' ? (
          <p role="alert" className="grid h-full place-items-center p-8 text-center text-ink-soft">
            This browser can't show the 3D model. The sizes and photo are still on this page.
          </p>
        ) : (
          <>
            <div ref={box} role="img" aria-label={label} className="h-full w-full cursor-grab active:cursor-grabbing" />
            {state === 'loading' && (
              <p role="status" className="absolute inset-0 grid place-items-center bg-sea-mist text-sm font-semibold text-sea">
                Building the model…
              </p>
            )}
            {model === 'all' && (
              <ul ref={names} aria-hidden="true" className={cn('pointer-events-none absolute left-0 top-0', state === 'loading' && 'invisible')}>
                {landmarkModels.map((m) => (
                  <li key={m.id} data-model={m.id} className="absolute left-0 top-0 whitespace-nowrap rounded bg-white/90 px-1.5 py-0.5 text-[11px] font-semibold text-ink sm:text-xs">
                    {m.short}
                  </li>
                ))}
              </ul>
            )}
            <div role="group" aria-label="Move the view" className="absolute bottom-3 right-3 flex gap-1.5">
              <button type="button" className={BUTTON} onClick={act((s) => s.turn(-STEP))}>
                <RotateCw className="h-4 w-4" aria-hidden="true" />
                <span className="sr-only">Turn left</span>
              </button>
              <button type="button" className={BUTTON} onClick={act((s) => s.turn(STEP))}>
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span className="sr-only">Turn right</span>
              </button>
              <button type="button" className={BUTTON} onClick={act((s) => s.zoom(0.75))}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span className="sr-only">Move closer</span>
              </button>
              <button type="button" className={BUTTON} onClick={act((s) => s.zoom(1.33))}>
                <Minus className="h-4 w-4" aria-hidden="true" />
                <span className="sr-only">Move away</span>
              </button>
              <button type="button" className={BUTTON} onClick={act((s) => s.go(home))}>
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
                <span className="sr-only">Show all of it</span>
              </button>
              <button type="button" className={BUTTON} onClick={() => setSpinning((s) => !s)}>
                {spinning ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
                <span className="sr-only">{spinning ? 'Stop turning' : 'Turn slowly'}</span>
              </button>
            </div>
          </>
        )}
      </div>
      {state !== 'failed' && (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          <div role="group" aria-label="Time of day" className="flex overflow-hidden rounded-md border border-ink/20">
            {TIMES.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={t.id === time}
                onClick={() => setTime(t.id)}
                className={cn(CHOICE, 'focus-visible:-outline-offset-2', t.id === time ? 'bg-sea text-white' : 'bg-white text-ink-soft hover:text-sea')}
              >
                {t.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-pressed={rays}
            disabled={state === 'loading'}
            onClick={() => {
              setProgress(undefined);
              setNoRays(false);
              setSpinning(false);
              setRays((r) => !r);
            }}
            className={cn(CHOICE, 'inline-flex items-center gap-2 rounded-md border', 'disabled:opacity-60', rays ? 'border-sea bg-sea text-white' : 'border-ink/20 bg-white text-ink-soft hover:border-sea hover:text-sea')}
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Ray-traced view
          </button>
          {rays && <p className="text-sm tabular-nums text-ink-soft">{status}</p>}
          {noRays && <p className="text-sm text-ink-soft">{NO_RAYS}</p>}
          {/* Always here, so screen readers hear the start and the end but not every step between. */}
          <p role="status" className="sr-only">
            {noRays ? NO_RAYS : !rays ? '' : progress === 1 ? 'The ray-traced picture is finished.' : 'Drawing the ray-traced picture.'}
          </p>
        </div>
      )}
    </div>
  );
}

function useStage(
  boxRef: RefObject<HTMLDivElement | null>,
  namesRef: RefObject<HTMLUListElement | null>,
  stageRef: RefObject<Stage | null>,
  model: ModelId | 'all',
  home: CameraView,
  events: StageEvents,
) {
  const first = useRef(events);
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const on = first.current;
    try {
      const stage = openStage(box, model, home, 'morning', {
        ...on,
        onMove: (project) => {
          if (namesRef.current) placeNames(namesRef.current, box, project);
        },
      });
      stageRef.current = stage;
      return () => {
        stageRef.current = null;
        stage.stop();
      };
    } catch (error) {
      on.onFail(error);
    }
  }, [boxRef, namesRef, stageRef, model, home]);
}
