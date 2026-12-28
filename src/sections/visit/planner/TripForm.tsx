import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { Check } from 'lucide-react';
import { interests, type Interest } from '@/data/placesData';
import { bases, MAX_DAYS, paces, type Base, type Pace, type TripOptions } from '@/lib/tripPlanner';
import type { IsoDate } from '@/lib/dates';
import { cn } from '@/lib/utils';

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const FIELD = 'h-12 w-full rounded-md border border-ink/25 bg-white px-3 text-ink';

/** A native radio or checkbox drawn as a button. */
function Choice({ type, name, checked, onChange, children, className }: {
  type: 'radio' | 'checkbox';
  name: string;
  checked: boolean;
  onChange: () => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label
      className={cn(
        'flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-md border px-4 py-2 text-center text-sm font-semibold transition-colors',
        'has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-tram has-[:focus-visible]:shadow-[0_0_0_5px_rgb(var(--ink))]',
        checked ? 'border-sea bg-sea text-white' : 'border-ink/25 bg-white text-ink hover:border-sea',
        className,
      )}
    >
      <input type={type} name={name} checked={checked} onChange={onChange} className="sr-only" />
      {type === 'checkbox' && checked && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
      <span>{children}</span>
    </label>
  );
}

export default function TripForm({ initial, hasPlan, onBuild }: {
  initial: TripOptions;
  hasPlan: boolean;
  onBuild: (options: TripOptions) => void;
}) {
  const id = useId();
  // A first day that has passed would fail the date field's own check and block the form.
  const [options, setOptions] = useState(() => ({
    ...initial,
    start: initial.start && initial.start >= today() ? initial.start : undefined,
  }));
  const set = (patch: Partial<TripOptions>) => setOptions((o) => ({ ...o, ...patch }));

  const toggle = (interest: Interest) =>
    set({
      interests: options.interests.includes(interest)
        ? options.interests.filter((i) => i !== interest)
        : [...options.interests, interest],
    });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onBuild(options);
  };

  return (
    <form onSubmit={submit} className="grid gap-x-10 gap-y-7 rounded-lg bg-white p-5 sm:p-8 lg:grid-cols-2">
      <div>
        <label htmlFor={`${id}-start`} className="mb-2 block font-semibold text-ink">
          First day <span className="font-normal text-ink-soft">(optional)</span>
        </label>
        <input
          id={`${id}-start`}
          type="date"
          min={today()}
          value={options.start ?? ''}
          onChange={(e) => set({ start: (e.target.value || undefined) as IsoDate | undefined })}
          aria-describedby={`${id}-start-help`}
          className={FIELD}
        />
        <p id={`${id}-start-help`} className="mt-2 text-sm text-ink-soft">
          With a date, the plan avoids days when places are closed.
        </p>
      </div>

      <fieldset>
        <legend className="mb-2 font-semibold text-ink">How many days?</legend>
        <div className="grid grid-cols-5 gap-2">
          {Array.from({ length: MAX_DAYS }, (_, i) => i + 1).map((n) => (
            <Choice key={n} type="radio" name={`${id}-days`} checked={options.days === n} onChange={() => set({ days: n })} className="px-2">
              {n}
              <span className="sr-only">{n === 1 ? ' day' : ' days'}</span>
            </Choice>
          ))}
        </div>
      </fieldset>

      <fieldset className="lg:col-span-2">
        <legend className="mb-2 font-semibold text-ink">
          What would you like to see? <span className="font-normal text-ink-soft">(leave empty for a first visit)</span>
        </legend>
        <div className="flex flex-wrap gap-2">
          {interests.map((i) => (
            <Choice key={i.id} type="checkbox" name={`${id}-likes`} checked={options.interests.includes(i.id)} onChange={() => toggle(i.id)}>
              {i.label}
            </Choice>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor={`${id}-base`} className="mb-2 block font-semibold text-ink">
          Where will you start each day?
        </label>
        <select id={`${id}-base`} value={options.base} onChange={(e) => set({ base: e.target.value as Base })} className={FIELD}>
          {Object.entries(bases).map(([key, b]) => (
            <option key={key} value={key}>
              {b.label} ({b.note})
            </option>
          ))}
        </select>
      </div>

      <fieldset>
        <legend className="mb-2 font-semibold text-ink">Pace</legend>
        <div className="grid grid-cols-3 gap-2">
          {Object.entries(paces).map(([key, p]) => (
            <Choice key={key} type="radio" name={`${id}-pace`} checked={options.pace === key} onChange={() => set({ pace: key as Pace })} className="px-2">
              {p.label}
            </Choice>
          ))}
        </div>
        <p className="mt-2 text-sm text-ink-soft">{paces[options.pace].note}</p>
      </fieldset>

      <div className="lg:col-span-2">
        <button type="submit" className="alex-btn-primary min-h-12 w-full sm:w-auto">
          {hasPlan ? 'Make a new plan' : 'Make my plan'}
        </button>
      </div>
    </form>
  );
}
