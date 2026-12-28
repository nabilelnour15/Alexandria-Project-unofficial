import { ExternalLink } from 'lucide-react';
import type { OpeningHours } from '@/data/placesData';
import { formatDate } from '@/lib/dates';

/** Opening hours with where they came from and when they were checked. */
export default function HoursNote({ hours }: { hours: OpeningHours }) {
  return (
    <div className="text-sm">
      <p className="text-pretty text-ink">{hours.label}</p>
      <p className="mt-1 text-ink-soft">
        {hours.confidence}, checked {formatDate(hours.asOf)}:{' '}
        <a
          href={hours.source.url}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-sm text-sea underline underline-offset-2 hover:text-ink"
        >
          {hours.source.label}
          <ExternalLink className="ml-1 inline h-3 w-3 align-[-1px]" aria-hidden="true" />
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </p>
    </div>
  );
}
