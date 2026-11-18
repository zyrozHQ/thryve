import { useState, type FormEvent } from 'react';
import { useRemovePlannerEntry, useUpdatePlannerEntry } from '../api';
import type { PlanTarget, PlannerEntry, PlannerEntryUpdate } from '../types';

export function formatTargets(entry: Pick<PlannerEntry, 'sets' | 'reps' | 'weight'>): string {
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

/** `readOnly` (Story 17-05): a past date — no edit or remove. */
export function PlannerEntryCard({ target, entry, readOnly = false }: { target: PlanTarget; entry: PlannerEntry; readOnly?: boolean }) {
  const update = useUpdatePlannerEntry(target);
  const remove = useRemovePlannerEntry(target);
  const [editing, setEditing] = useState(false);
  const [sets, setSets] = useState(String(entry.sets));
  const [reps, setReps] = useState(String(entry.reps));
  const [weight, setWeight] = useState(entry.weight === null ? '' : String(entry.weight));
  const [error, setError] = useState<string | null>(null);

  async function save(event: FormEvent) {
    event.preventDefault();
    const result = validate(sets, reps, weight);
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
          <div className="flex gap-1.5">
            {field('Sets', sets, setSets)}
            {field('Reps', reps, setReps)}
            {field('Weight (kg)', weight, setWeight)}
          </div>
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
