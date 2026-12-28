import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, ExternalLink } from 'lucide-react';
import PageMeta from '@/components/PageMeta';
import RouteErrorBoundary from '@/components/RouteErrorBoundary';
import { landmarkModelById, landmarkModels, type CameraView, type LandmarkModel } from '@/data/landmarkModels';
import { places, type ModelId } from '@/data/placesData';
import { cn } from '@/lib/utils';

const LandmarkViewer = lazy(() => import('@/components/landmarks/LandmarkViewer'));

const LINK = 'inline-flex min-h-11 items-center gap-1.5 rounded-sm font-semibold text-sea underline decoration-gold decoration-2 underline-offset-4 transition-colors hover:text-ink';

/** Tallest first. The Pharos leads on any of its estimates. */
const BY_HEIGHT: readonly ModelId[] = ['pharos', 'mursi', 'library', 'pillar', 'stanley', 'qaitbay', 'theatre'];

export default function LandmarksPage() {
  const [params, setParams] = useSearchParams();
  const asked = params.get('view');
  const all = asked === 'all';
  const current = landmarkModelById.get(asked as ModelId) ?? landmarkModels[0];
  const id = all ? 'all' : current.id;
  // The part being looked at, kept with its model so a change of model drops it.
  const [part, setPart] = useState<{ id: string; name: string; view: CameraView }>();
  const stage = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  // On a phone the buttons scroll sideways, so bring the chosen one into sight.
  useEffect(() => {
    const reveal = () => {
      const chosen = row.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (row.current && chosen) row.current.scrollLeft = chosen.offsetLeft - (row.current.clientWidth - chosen.offsetWidth) / 2;
    };
    reveal();
    // Button widths change once the web font arrives.
    void document.fonts.ready.then(reveal);
  }, [id]);
  const shown = part?.id === id ? part : undefined;

  const show = (next: ModelId | 'all') => {
    setPart(undefined);
    setParams({ view: next }, { replace: true });
    if (stage.current && stage.current.getBoundingClientRect().top < 0) stage.current.scrollIntoView({ block: 'start' });
  };

  const look = (name: string, view: CameraView) => {
    // A fresh object each time, so choosing the same part again goes back to it.
    setPart({ id, name, view: { ...view } });
    if (window.matchMedia('(max-width: 1023px)').matches) stage.current?.scrollIntoView({ block: 'start' });
  };

  return (
    <div className="bg-white pt-20">
      <PageMeta path="/landmarks" />
      <div className="alex-container pb-20 pt-6 md:pb-28 md:pt-10">
        <h1 className="text-[clamp(2.25rem,1.6rem+2.4vw,3.5rem)] text-ink">Landmarks in 3D</h1>
        <p className="mt-2 max-w-3xl text-pretty text-ink-soft">
          Models built to published sizes, with stone, sky and sunlight made to look real. Turn them, go closer, or stand them
          side by side. The small blue figures are people 1.7 m tall.
        </p>

        <div ref={stage} role="group" aria-label="Choose a landmark" className="mt-5 scroll-mt-24">
          <div ref={row} className="relative -mx-4 -my-2 flex gap-2 overflow-x-auto px-4 py-2 lg:mx-0 lg:flex-wrap lg:px-0">
            {[...landmarkModels.map((m) => ({ id: m.id as ModelId | 'all', label: m.short })), { id: 'all' as const, label: 'Side by side' }].map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={m.id === id}
                onClick={() => show(m.id)}
                className={cn(
                  'min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold transition-colors',
                  m.id === id ? 'border-sea bg-sea text-white' : 'border-ink/20 bg-white text-ink-soft hover:border-sea hover:text-sea',
                )}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="lg:sticky lg:top-24 lg:self-start">
            <div className="relative">
              <RouteErrorBoundary silent>
                <Suspense fallback={<div role="status" className="grid h-[26rem] place-items-center rounded-lg bg-sea-mist text-sm font-semibold text-sea sm:h-[34rem]">Loading the model…</div>}>
                  <LandmarkViewer
                    key={id}
                    model={id}
                    view={shown?.view}
                    label={all ? 'All seven landmarks standing side by side at the same scale' : `3D model: ${current.name}. ${current.status}.`}
                    className="h-[26rem] sm:h-[34rem]"
                  />
                </Suspense>
              </RouteErrorBoundary>
              <p className="pointer-events-none absolute left-3 top-3 rounded bg-white/95 px-2 py-1 text-xs font-semibold text-ink">
                {all ? 'All at the same scale' : current.status}
              </p>
            </div>
            <p className="mt-2 text-sm text-ink-soft">
              Drag to turn. Use the buttons to go closer<span className="[@media(pointer:coarse)]:hidden">, or hold Ctrl and scroll</span>.
              The picture sharpens when you stop. The ray-traced view follows light as it bounces between surfaces, so it takes
              longer and uses more battery.
            </p>
          </div>

          {all ? <Compare onShow={show} /> : <Details model={current} chosen={shown?.name} onLook={look} />}
        </div>
      </div>
    </div>
  );
}

function Details({ model, chosen, onLook }: { model: LandmarkModel; chosen?: string; onLook: (name: string, view: CameraView) => void }) {
  const place = places.find((p) => p.model === model.id);
  return (
    <section aria-labelledby="model-name">
      <h2 id="model-name" className="text-3xl text-ink md:text-4xl">
        {model.name}
      </h2>
      <p lang="ar" dir="rtl" className="mt-1 text-left text-lg text-ink-soft">
        {model.nameAr}
      </p>
      <p className="mt-3 text-pretty text-ink-soft">{model.summary}</p>

      <h3 className="mt-6 font-sans text-base font-semibold text-ink">Look closer</h3>
      <ul className="mt-2 border-t border-limestone">
        {model.parts.map((p) => (
          <li key={p.name} className="border-b border-limestone">
            <button
              type="button"
              aria-pressed={chosen === p.name}
              onClick={() => onLook(p.name, p.view)}
              className={cn('block w-full rounded-sm px-2 py-3 text-left transition-colors', chosen === p.name ? 'bg-sea-mist' : 'hover:bg-sea-mist/60')}
            >
              <span className="block font-semibold text-sea">{p.name}</span>
              <span className="mt-0.5 block text-pretty text-sm text-ink-soft">{p.text}</span>
            </button>
          </li>
        ))}
      </ul>

      <h3 className="mt-6 font-sans text-base font-semibold text-ink">Sizes</h3>
      <dl className="mt-2 text-sm">
        {model.sizes.map((s) => (
          <div key={s.label} className="flex justify-between gap-4 py-1.5">
            <dt className="text-ink-soft">{s.label}</dt>
            <dd className="text-right font-semibold tabular-nums text-ink">{s.value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-pretty text-sm text-ink-soft">{model.guessed}</p>
      <ul className="mt-3 text-sm">
        {model.sources.map((s) => (
          <li key={s.url}>
            <a href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-8 items-center gap-1 rounded-sm text-sea underline underline-offset-4 hover:text-ink">
              {s.label}
              <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </li>
        ))}
      </ul>

      <figure className="mt-6">
        <img
          src={model.photo.src}
          alt={model.photo.alt}
          loading="lazy"
          decoding="async"
          className="aspect-[3/2] w-full rounded-lg object-cover outline outline-1 -outline-offset-1 outline-black/10"
        />
        <figcaption className="mt-2 text-sm text-ink-soft">
          {model.id === 'pharos' ? 'An old engraving, drawn long after it had gone.' : 'The real thing.'}
        </figcaption>
      </figure>
      {place && (
        <Link to={`/map?place=${place.id}`} className={`mt-3 ${LINK}`}>
          Opening hours and directions
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      )}
    </section>
  );
}

function Compare({ onShow }: { onShow: (id: ModelId) => void }) {
  return (
    <section aria-labelledby="compare-name">
      <h2 id="compare-name" className="text-3xl text-ink md:text-4xl">
        Side by side
      </h2>
      <p className="mt-3 text-pretty text-ink-soft">
        If the Pharos still stood, it would be the tallest of them all by some 30 metres or more.
      </p>
      <ol className="mt-5 border-t border-limestone">
        {BY_HEIGHT.map((id) => {
          const m = landmarkModelById.get(id)!;
          return (
            <li key={id} className="border-b border-limestone">
              <button type="button" onClick={() => onShow(id)} className="block w-full rounded-sm px-2 py-3 text-left transition-colors hover:bg-sea-mist/60">
                <span className="block font-semibold text-sea">{m.name}</span>
                <span className="mt-0.5 block text-sm tabular-nums text-ink-soft">{m.height}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
