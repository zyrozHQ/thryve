import { useState } from 'react';
import { useDatedPlan, useDatedPlanRange, useMoveDatedPlan, useResetDatedPlan } from './api';
import { ExercisePicker } from './components/ExercisePicker';
import { PlannerEntryCard } from './components/PlannerEntryCard';
import type { DatedPlanSummary, PlanTarget } from './types';

const WEEKS = 13;

/** Local "YYYY-MM-DD" — the backend's calendar days. */
function dateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function parse(date: string): Date {
  return new Date(`${date}T12:00:00`);
}

/** "Mon 23 Nov". */
export function formatDateLabel(date: string): string {
  return parse(date).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

/** Monday of this week through 13 weeks later. */
function calendarRange(): { from: string; to: string } {
  const start = new Date();
  start.setHours(12, 0, 0, 0);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  const end = new Date(start);
  end.setDate(end.getDate() + WEEKS * 7 - 1);
  return { from: dateKey(start), to: dateKey(end) };
}

function cellName(row: DatedPlanSummary): string {
  const count =
    row.exerciseCount === 0
      ? 'rest'
      : `${row.exerciseCount} exercise${row.exerciseCount === 1 ? '' : 's'}`;
  return `${formatDateLabel(row.date)} — ${count}${row.isOneTime ? ', one-time' : ''}`;
}

function DateEditor({
  date,
  today,
  onMoved,
}: {
  date: string;
  today: string;
  onMoved: (to: string) => void;
}) {
  const plan = useDatedPlan(date);
  const reset = useResetDatedPlan(date);
  const move = useMoveDatedPlan(date);
  const [picking, setPicking] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [moveTo, setMoveTo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const label = formatDateLabel(date);
  const isPast = date < today;
  const target: PlanTarget = { kind: 'date', date };
  const entries = plan.data?.exercises ?? [];

  async function doMove() {
    setError(null);
    try {
      await move.mutateAsync(moveTo);
      setMoveTo('');
      onMoved(moveTo);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Move failed');
    }
  }

  return (
    <section
      aria-label={`Plan for ${label}`}
      className="space-y-3 rounded-xl bg-white p-4 shadow-sm ring-1 ring-zinc-200 lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto"
    >
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-semibold">{label}</h2>
        {plan.data && (
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-medium ${plan.data.isOneTime ? 'bg-sky-600 text-white' : 'bg-white text-zinc-600 ring-1 ring-zinc-300'}`}
          >
            {plan.data.isOneTime ? 'One-time plan' : 'Weekly plan'}
          </span>
        )}
        {isPast && <span className="text-xs text-zinc-500">Past day — read only</span>}
      </div>

      {plan.isPending && <p className="text-sm text-zinc-500">Loading…</p>}
      {plan.isError && (
        <p role="alert" className="text-sm text-red-600">
          Couldn't load.{' '}
          <button type="button" onClick={() => plan.refetch()} className="underline">
            Retry
          </button>
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      {plan.data && entries.length === 0 && (
        <p className="text-sm text-zinc-500">Rest day — add an exercise</p>
      )}
      {entries.length > 0 && (
        <ul className="grid gap-2">
          {entries.map((entry) => (
            <PlannerEntryCard key={entry.id} target={target} entry={entry} readOnly={isPast} />
          ))}
        </ul>
      )}

      {!isPast && (
        <div className="flex flex-col gap-3">
          <button
            type="button"
            aria-label={`Add to ${label}`}
            onClick={() => setPicking(true)}
            className="w-full rounded-lg border border-dashed border-zinc-400 px-3 py-2 text-sm text-zinc-600 hover:bg-zinc-50"
          >
            + Add
          </button>
          {plan.data?.isOneTime &&
            (confirmingReset ? (
              <span className="flex items-center gap-2 text-sm">
                Back to the weekly plan?
                <button
                  type="button"
                  onClick={async () => {
                    await reset.mutateAsync(undefined);
                    setConfirmingReset(false);
                  }}
                  className="rounded bg-red-600 px-2 py-1 text-white"
                >
                  Confirm reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingReset(false)}
                  className="underline"
                >
                  Cancel
                </button>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingReset(true)}
                className="text-sm text-red-700 underline"
              >
                Reset to weekly plan
              </button>
            ))}
          {plan.data?.isOneTime && (
            <span className="flex items-end gap-2 border-t border-zinc-200 pt-3 text-sm">
              <label className="flex flex-1 flex-col text-xs">
                Move to date
                <input
                  type="date"
                  min={today}
                  value={moveTo}
                  onChange={(e) => setMoveTo(e.target.value)}
                  className="rounded border border-zinc-300 px-2 py-1 text-sm"
                />
              </label>
              <button
                type="button"
                disabled={!moveTo || moveTo === date || move.isPending}
                onClick={doMove}
                className="rounded bg-zinc-900 px-2 py-1 text-white disabled:opacity-50"
              >
                Move
              </button>
            </span>
          )}
        </div>
      )}
      {plan.data?.isOneTime && !isPast && (
        <p className="text-xs text-zinc-500">
          Moving replaces any one-time plan on the target date; this date goes back to its weekly
          plan.
        </p>
      )}
      {picking && (
        <ExercisePicker
          target={target}
          dayLabel={label}
          entries={entries}
          onClose={() => setPicking(false)}
        />
      )}
    </section>
  );
}

/** Story 17-05 — plan dates ahead: ~3 months of week rows; a date with its
 * own one-time plan replaces its weekday's plan for that date (Epic 17). */
export function CalendarPage() {
  const today = dateKey(new Date());
  const [{ from, to }] = useState(calendarRange);
  const range = useDatedPlanRange(from, to);
  const [selected, setSelected] = useState(today);

  return (
    <main className="mx-auto max-w-7xl space-y-4 px-4 py-6">
      <h1 className="text-2xl font-semibold">Calendar</h1>
      <p className="text-sm text-zinc-600">
        Days marked <span className="font-medium text-sky-700">one-time</span> have their own plan;
        the rest follow the weekly planner.
      </p>
      {range.isPending && <p className="text-sm text-zinc-500">Loading…</p>}
      {range.isError && (
        <p role="alert" className="text-sm text-red-600">
          Couldn't load the calendar.{' '}
          <button type="button" onClick={() => range.refetch()} className="underline">
            Retry
          </button>
        </p>
      )}
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_26rem]">
        <div>
          {range.data && (
            <div className="grid grid-cols-7 gap-1">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                <div
                  key={d}
                  className="sticky top-0 z-[1] bg-zinc-50 px-1 py-1 text-xs font-semibold text-zinc-500"
                >
                  {d}
                </div>
              ))}
              {range.data.map((row) => {
                const isSelected = row.date === selected;
                const isPast = row.date < today;
                return (
                  <button
                    key={row.date}
                    type="button"
                    aria-label={cellName(row)}
                    aria-pressed={isSelected}
                    onClick={() => setSelected(row.date)}
                    className={`flex min-h-14 flex-col items-start rounded-lg p-1.5 text-left text-xs ring-1 hover:ring-zinc-500 ${
                      isSelected
                        ? 'bg-zinc-900 text-white ring-zinc-900'
                        : row.isOneTime
                          ? 'bg-sky-50 ring-sky-300'
                          : 'bg-white ring-zinc-200'
                    } ${isPast ? 'opacity-50' : ''}`}
                  >
                    <span className="font-semibold">
                      {parse(row.date).getDate()}{' '}
                      {parse(row.date).getDate() === 1 || row.date === from
                        ? parse(row.date).toLocaleDateString('en-GB', { month: 'short' })
                        : ''}
                      {row.date === today && ' · today'}
                    </span>
                    <span>{row.exerciseCount === 0 ? 'Rest' : `${row.exerciseCount} ex`}</span>
                    {row.isOneTime && (
                      <span className={isSelected ? 'text-sky-200' : 'text-sky-700'}>one-time</span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
        <DateEditor key={selected} date={selected} today={today} onMoved={setSelected} />
      </div>
    </main>
  );
}
