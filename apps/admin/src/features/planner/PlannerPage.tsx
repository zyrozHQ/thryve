import { useId, useState } from 'react';
import { usePlannerDay } from './api';
import { ExercisePicker } from './components/ExercisePicker';
import { PlannerEntryCard } from './components/PlannerEntryCard';
import { DAYS, type DayKey } from './types';

function DayColumn({ day, label }: { day: DayKey; label: string }) {
  const headingId = useId();
  const plan = usePlannerDay(day);
  const [picking, setPicking] = useState(false);
  const entries = plan.data?.exercises ?? [];

  return (
    <section aria-labelledby={headingId} className="flex min-w-0 flex-col gap-2 rounded-xl bg-zinc-100 p-2">
      <h2 id={headingId} className="px-1 text-sm font-semibold">
        {label}
      </h2>
      {plan.isPending && <p className="px-1 text-xs text-zinc-500">Loading…</p>}
      {plan.isError && (
        <p role="alert" className="px-1 text-xs text-red-600">
          Couldn't load.{' '}
          <button type="button" onClick={() => plan.refetch()} className="underline">
            Retry
          </button>
        </p>
      )}
      {plan.data && entries.length === 0 && <p className="px-1 text-xs text-zinc-500">Rest day — add an exercise</p>}
      {entries.length > 0 && (
        <ul className="space-y-2">
          {entries.map((entry) => (
            <PlannerEntryCard key={entry.id} target={{ kind: 'day', day }} entry={entry} />
          ))}
        </ul>
      )}
      <button
        type="button"
        aria-label={`Add to ${label}`}
        onClick={() => setPicking(true)}
        className="rounded-lg border border-dashed border-zinc-400 py-1.5 text-sm text-zinc-600 hover:bg-white"
      >
        + Add
      </button>
      {picking && <ExercisePicker target={{ kind: 'day', day }} dayLabel={label} entries={entries} onClose={() => setPicking(false)} />}
    </section>
  );
}

/** Story 13-05 — the same weekly plan as the iPhone Planner. */
export function PlannerPage() {
  return (
    <main className="mx-auto max-w-7xl space-y-4 px-4 py-6">
      <h1 className="text-2xl font-semibold">Weekly planner</h1>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        {DAYS.map(({ key, label }) => (
          <DayColumn key={key} day={key} label={label} />
        ))}
      </div>
    </main>
  );
}
