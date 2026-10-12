import { useDeferredValue, useState } from 'react';
import { Link } from 'react-router';
import { useAdminExercises, useMissingMediaCounts, useSetExerciseHidden } from './api';
import { ExerciseFilterBar } from './components/ExerciseFilterBar';
import { ExerciseTable } from './components/ExerciseTable';
import type { ExerciseFilters, MissingFilter } from './types';

const INITIAL_FILTERS: ExerciseFilters = { search: '', bodyPart: '', includeHidden: false };

export function ExercisesPage() {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [missing, setMissing] = useState<MissingFilter>('all');
  const [page, setPage] = useState(1);
  // Typing doesn't fire a request per keystroke while React is busy.
  const deferredFilters = useDeferredValue(filters);

  const exercises = useAdminExercises(deferredFilters, missing, page);
  const counts = useMissingMediaCounts(deferredFilters);
  const pagination = exercises.data?.pagination;
  const setHidden = useSetExerciseHidden();

  return (
    <main className="mx-auto max-w-6xl space-y-4 px-4 py-6">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Exercises</h1>
        <Link to="/exercises/new" className="rounded-lg bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white">
          New exercise
        </Link>
      </header>

      <ExerciseFilterBar
        filters={filters}
        missing={missing}
        counts={counts.data}
        onFiltersChange={(next) => {
          setFilters(next);
          setPage(1);
        }}
        onMissingChange={(next) => {
          setMissing(next);
          setPage(1);
        }}
      />

      {exercises.isPending && <p className="text-zinc-500">Loading exercises…</p>}
      {exercises.isError && (
        <div role="alert" className="flex items-center gap-3 text-red-600">
          Couldn't load exercises.
          <button type="button" onClick={() => exercises.refetch()} className="underline">
            Retry
          </button>
        </div>
      )}
      {exercises.data && exercises.data.items.length === 0 && <p className="text-zinc-500">No exercises match</p>}
      {exercises.data && exercises.data.items.length > 0 && (
        <ExerciseTable exercises={exercises.data.items} onUnhide={(e) => setHidden.mutate({ id: e.id, hidden: false })} />
      )}

      {pagination && pagination.totalPages > 1 && (
        <nav className="flex items-center justify-between text-sm" aria-label="Pagination">
          <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded border px-3 py-1 disabled:opacity-40">
            Previous
          </button>
          <span>
            Page {pagination.currentPage} of {pagination.totalPages} · {pagination.totalItems.toLocaleString('en-US')} exercises
          </span>
          <button
            type="button"
            disabled={page >= pagination.totalPages}
            onClick={() => setPage(page + 1)}
            className="rounded border px-3 py-1 disabled:opacity-40"
          >
            Next
          </button>
        </nav>
      )}
    </main>
  );
}
