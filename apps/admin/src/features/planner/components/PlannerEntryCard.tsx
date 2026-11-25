import { useState, type FormEvent } from 'react';
import { useRemovePlannerEntry, useUpdatePlannerEntry } from '../api';
import type { Cardio, PlanTarget, PlannerEntry, PlannerEntryUpdate } from '../types';

export function formatTargets(entry: Pick<PlannerEntry, 'sets' | 'reps' | 'weight'> & { summary?: string }): string {
  // Story 19-04 — a timed entry reads by its cardio summary.
  if (entry.summary) return entry.summary;
  return `${entry.sets} × ${entry.reps}${entry.weight !== null ? ` · ${entry.weight} kg` : ''}`;
}

/** The app's rules (`UpdatePlannerExerciseDto`): whole sets/reps above 0,
 * weight above 0 or left empty. */
function validate(sets: string, reps: string, weight: string): { changes?: PlannerEntryUpdate; error?: string } {
  const wholeAboveZero = (value: string) => /^\d+$/.test(value.trim()) && Number(value) > 0;
  if (!wholeAboveZero(sets)) return { error: 'Sets must be a whole number above 0' };
  if (!wholeAboveZero(reps)) return { error: 'Reps must be a whole number above 0' };
  const changes: PlannerEntryUpdate = { sets: Number(sets), reps: Number(reps) };
  if (weight.trim()) {
    const kg = Number(weight);
    if (!Number.isFinite(kg) || kg <= 0) return { error: 'Weight must be above 0' };
    changes.weight = kg;
  }
  return { changes };
}

type CardioForm = Record<'minutes' | 'speedKmh' | 'inclinePct' | 'zone' | 'rounds' | 'workMinutes' | 'workNote' | 'restMinutes' | 'restNote', string>;

function cardioForm(c?: Cardio): CardioForm {
  const s = (v?: number | string) => (v === undefined ? '' : String(v));
  return {
    minutes: s(c?.minutes),
    speedKmh: s(c?.speedKmh),
    inclinePct: s(c?.inclinePct),
    zone: c?.zone ?? '',
    rounds: s(c?.intervals?.rounds),
    workMinutes: s(c?.intervals?.workMinutes),
    workNote: c?.intervals?.workNote ?? '',
    restMinutes: s(c?.intervals?.restMinutes),
    restNote: c?.intervals?.restNote ?? '',
  };
}

/** Story 19-04 — the app's cardio rules; only filled fields are sent. */
function validateCardio(f: CardioForm): { cardio?: Cardio; error?: string } {
  const num = (v: string) => (v.trim() === '' ? undefined : Number(v));
  const minutes = num(f.minutes);
  if (!minutes || minutes <= 0) return { error: 'Minutes must be above 0' };
  const cardio: Cardio = { minutes };
  const speed = num(f.speedKmh);
  if (speed !== undefined) cardio.speedKmh = speed;
  const incline = num(f.inclinePct);
  if (incline !== undefined) cardio.inclinePct = incline;
  if (f.zone.trim()) cardio.zone = f.zone.trim();
  const rounds = num(f.rounds);
  if (rounds !== undefined) {
    const work = num(f.workMinutes);
    const rest = num(f.restMinutes);
    if (!work || rest === undefined) return { error: 'Intervals need work and rest minutes' };
    cardio.intervals = { rounds, workMinutes: work, restMinutes: rest };
    if (f.workNote.trim()) cardio.intervals.workNote = f.workNote.trim();
    if (f.restNote.trim()) cardio.intervals.restNote = f.restNote.trim();
  }
  return { cardio };
}

/** `readOnly` (Story 17-05): a past date — no edit or remove. */
export function PlannerEntryCard({ target, entry, readOnly = false }: { target: PlanTarget; entry: PlannerEntry; readOnly?: boolean }) {
  const update = useUpdatePlannerEntry(target);
  const remove = useRemovePlannerEntry(target);
  const [editing, setEditing] = useState(false);
  const [sets, setSets] = useState(String(entry.sets));
  const [reps, setReps] = useState(String(entry.reps));
  const [weight, setWeight] = useState(entry.weight === null ? '' : String(entry.weight));
  const [error, setError] = useState<string | null>(null);
  const wasTimed = entry.kind === 'timed' || !!entry.cardio;
  const [timed, setTimed] = useState(wasTimed);
  const [cardio, setCardio] = useState<CardioForm>(cardioForm(entry.cardio));

  async function save(event: FormEvent) {
    event.preventDefault();
    let result: { changes?: PlannerEntryUpdate; error?: string };
    if (timed) {
      const c = validateCardio(cardio);
      result = c.cardio ? { changes: { cardio: c.cardio } } : { error: c.error };
    } else {
      result = validate(sets, reps, weight);
      if (result.changes && wasTimed) result.changes = { cardio: null, ...result.changes };
    }
    setError(result.error ?? null);
    if (!result.changes) return;
    try {
      await update.mutateAsync({ id: entry.id, changes: result.changes });
      setEditing(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Save failed');
    }
  }

  const field = (label: string, value: string, onChange: (v: string) => void) => (
    <label className="flex flex-col text-xs">
      {label}
      <input
        inputMode="decimal"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-16 rounded border border-zinc-300 px-1.5 py-1 text-sm"
      />
    </label>
  );

  const textField = (label: string, value: string, onChange: (v: string) => void) => (
    <label className="flex flex-col text-xs">
      {label}
      <input value={value} onChange={(e) => onChange(e.target.value)} className="w-28 rounded border border-zinc-300 px-1.5 py-1 text-sm" />
    </label>
  );

  return (
    <li className="space-y-2 rounded-lg bg-white p-2 ring-1 ring-zinc-200">
      <div className="flex items-start gap-2">
        {entry.imageUrl ? (
          <img src={entry.imageUrl} alt={entry.name} className="h-10 w-10 shrink-0 rounded object-cover" />
        ) : (
          <div className="h-10 w-10 shrink-0 rounded bg-zinc-100" />
        )}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium leading-tight">{entry.name}</p>
          {!editing && <p className="text-xs text-zinc-600">{formatTargets(entry)}</p>}
        </div>
        {!readOnly && (
        <button
          type="button"
          aria-label={`Remove ${entry.name}`}
          onClick={() => remove.mutate(entry.id)}
          disabled={remove.isPending}
          className="text-zinc-400 hover:text-red-600"
        >
          ✕
        </button>
        )}
      </div>
      {editing ? (
        <form onSubmit={save} className="space-y-1">
          <label className="flex items-center gap-1 text-xs">
            <input type="checkbox" checked={timed} onChange={(e) => setTimed(e.target.checked)} />
            Timed (cardio)
          </label>
          {timed ? (
            <div className="flex flex-wrap gap-1.5">
              {field('Minutes', cardio.minutes, (v) => setCardio({ ...cardio, minutes: v }))}
              {field('Speed (km/h)', cardio.speedKmh, (v) => setCardio({ ...cardio, speedKmh: v }))}
              {field('Incline (%)', cardio.inclinePct, (v) => setCardio({ ...cardio, inclinePct: v }))}
              {textField('Zone', cardio.zone, (v) => setCardio({ ...cardio, zone: v }))}
              {field('Rounds', cardio.rounds, (v) => setCardio({ ...cardio, rounds: v }))}
              {field('Work (min)', cardio.workMinutes, (v) => setCardio({ ...cardio, workMinutes: v }))}
              {textField('Work note', cardio.workNote, (v) => setCardio({ ...cardio, workNote: v }))}
              {field('Rest (min)', cardio.restMinutes, (v) => setCardio({ ...cardio, restMinutes: v }))}
              {textField('Rest note', cardio.restNote, (v) => setCardio({ ...cardio, restNote: v }))}
            </div>
          ) : (
          <div className="flex gap-1.5">
            {field('Sets', sets, setSets)}
            {field('Reps', reps, setReps)}
            {field('Weight (kg)', weight, setWeight)}
          </div>
          )}
          {error && <p className="text-xs text-red-600">{error}</p>}
          <div className="flex gap-2 text-xs">
            <button type="submit" disabled={update.isPending} className="rounded bg-zinc-900 px-2 py-1 text-white">
              Save
            </button>
            <button type="button" onClick={() => setEditing(false)} className="underline">
              Cancel
            </button>
          </div>
        </form>
      ) : (
        !readOnly && (
          <button type="button" onClick={() => setEditing(true)} className="text-xs text-sky-700 underline">
            Edit
          </button>
        )
      )}
    </li>
  );
}
