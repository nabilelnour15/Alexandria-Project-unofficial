import { Link } from 'react-router-dom';
import { BookOpen, Box, Map as MapIcon } from 'lucide-react';
import CornicheStrip from './CornicheStrip';
import { sightPath } from '@/lib/sights';

/** Sights away from the seafront, so the photo strip doesn't hide them. Names must match visitData. */
const INLAND = ['Catacombs of Kom el Shoqafa', "Pompey's Pillar", 'Roman Theatre'];

const MORE = [
  { to: '/map', label: 'Map of the city', note: 'Landmarks, museums, beaches and places to eat.', icon: MapIcon },
  { to: '/landmarks', label: 'Landmarks in 3D', note: 'Turn them round, or stand them side by side with the lost lighthouse.', icon: Box },
  { to: '/visit', label: 'Visitor guide', note: 'When to go, getting around, eating and where to stay.', icon: BookOpen },
];

export default function VisitTeaser() {
  return (
    <section aria-labelledby="visit-teaser-title" className="alex-section bg-limestone-wash">
      <div className="alex-container">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <h2 id="visit-teaser-title" className="text-ink">
              Plan your visit
            </h2>
            <p className="mt-4 text-pretty text-lg text-ink-soft">
              Say how long you have and what you like, and get a day-by-day plan with opening hours and
              travel times.
            </p>
          </div>
          <Link to="/visit#plan" className="alex-btn-primary shrink-0">
            Build your trip
          </Link>
        </div>

        <h3 className="mb-4 mt-12 text-xl text-ink">Along the Corniche, west to east</h3>
        <CornicheStrip />

        <div className="mt-8 flex flex-wrap items-baseline gap-x-6 gap-y-1 border-t border-ink/15 pt-4">
          <h3 className="font-sans text-base font-semibold text-ink">Away from the sea</h3>
          <ul className="flex flex-wrap gap-x-6">
            {INLAND.map((name) => (
              <li key={name}>
                <Link
                  to={sightPath(name)}
                  className="inline-flex min-h-10 items-center rounded-sm text-sea underline decoration-gold decoration-2 underline-offset-4 transition-colors hover:text-ink"
                >
                  {name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <ul className="mt-10 grid gap-x-8 md:grid-cols-3">
          {MORE.map(({ to, label, note, icon: Icon }) => (
            <li key={to} className="border-t-2 border-gold">
              <Link to={to} className="group flex h-full gap-4 rounded-sm py-5">
                <Icon className="mt-1 h-6 w-6 shrink-0 text-sea" aria-hidden="true" />
                <span>
                  <span className="block font-display text-2xl font-semibold leading-tight text-ink transition-colors group-hover:text-sea">
                    {label}
                  </span>
                  <span className="mt-1 block text-pretty text-ink-soft">{note}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
