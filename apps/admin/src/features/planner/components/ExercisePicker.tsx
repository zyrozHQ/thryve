import { useDeferredValue, useState } from 'react';
import { BODY_PART_CATEGORIES, type BodyPartCategory } from '@shared-types';
import { ApiError } from '@/core/api/client';
import { useAdminExercises } from '@/features/exercises/api';
import { useAddPlannerExercise } from '../api';
import type { PlanTarget, PlannerEntry } from '../types';

interface Props {
  target: PlanTarget;
  dayLabel: string;
  entries: PlannerEntry[];
  onClose: () => void;
}

/** Story 13-05 — the 13-02 catalog (search + body part, hidden excluded) as
 * a picker; exercises already in the day can't be added again. */
export function ExercisePicker({ target, dayLabel, entries, onClose }: Props) {
  const [search, setSearch] = useState('');
  const [bodyPart, setBodyPart] = useState<BodyPartCategory | ''>('');
  const filters = useDeferredValue({ search, bodyPart, equipment: '' as const, includeHidden: false });
  const catalog = useAdminExercises(filters, 'all', 1);
  const add = useAddPlannerExercise(target);
  const [error, setError] = useState<string | null>(null);
  const planned = new Set(entries.map((e) => e.exerciseId));
  const alreadyLabel = `Already in ${dayLabel}'s plan`;

  async function addExercise(exerciseId: string) {
    setError(null);
    try {
      await add.mutateAsync(exerciseId);
      onClose();
    } catch (e) {
      setError(e instanceof ApiError && e.status === 409 ? alreadyLabel : e instanceof Error ? e.message : 'Add failed');
    }
  }

  return (
    <div className="fixed inset-0 z-10 flex items-start justify-center bg-black/30 p-4 pt-16" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Add to ${dayLabel}`}
        className="flex max-h-[80vh] w-full max-w-lg flex-col gap-3 rounded-xl bg-white p-4 shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Add to {dayLabel}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="text-zinc-500">
            ✕
          </button>
        </div>
        <div className="flex gap-2">
          <input
            type="search"
            aria-label="Search by name"
            placeholder="Search by name"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 rounded-lg border border-zinc-300 px-3 py-2"
            autoFocus
          />
          <select
            aria-label="Body part"
            value={bodyPart}
            onChange={(e) => setBodyPart(e.target.value as BodyPartCategory | '')}
            className="rounded-lg border border-zinc-300 px-2 py-2"
          >
            <option value="">All</option>
            {BODY_PART_CATEGORIES.map((part) => (
              <option key={part} value={part}>
                {part}
              </option>
            ))}
          </select>
        </div>
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}
        {catalog.isPending && <p className="text-sm text-zinc-500">Loading…</p>}
        <ul className="divide-y divide-zinc-100 overflow-y-auto">
          {catalog.data?.items.map((exercise) => {
            const inDay = planned.has(exercise.id);
            return (
              <li key={exercise.id} className="flex items-center gap-2 py-2">
                {exercise.imageUrl ? (
                  <img src={exercise.imageUrl} alt="" className="h-8 w-8 rounded object-cover" />
                ) : (
                  <div className="h-8 w-8 rounded bg-zinc-100" />
                )}
                <span className="flex-1 text-sm">{exercise.name}</span>
                <button
                  type="button"
                  disabled={inDay || add.isPending}
                  onClick={() => addExercise(exercise.id)}
                  className="rounded border border-zinc-300 px-2 py-1 text-xs disabled:opacity-50"
                >
                  {inDay ? alreadyLabel : 'Add'}
                </button>
              </li>
            );
          })}
        </ul>
        {catalog.data?.pagination && catalog.data.pagination.totalItems > catalog.data.items.length && (
          <p className="text-xs text-zinc-500">Showing the first {catalog.data.items.length} — refine the search to find more.</p>
        )}
      </div>
    </div>
  );
}
