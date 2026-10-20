import { useDeferredValue, useState } from 'react';
import { Link } from 'react-router';
import { useAdminExercises, useMissingMediaCounts, useSetExerciseHidden, useSetExercisesHidden } from './api';
import { ExerciseFilterBar } from './components/ExerciseFilterBar';
import { ExerciseTable } from './components/ExerciseTable';
import type { ExerciseFilters, MissingFilter } from './types';

const INITIAL_FILTERS: ExerciseFilters = { search: '', bodyPart: '', equipment: '', includeHidden: false };

export function ExercisesPage() {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [missing, setMissing] = useState<MissingFilter>('all');
  const [page, setPage] = useState(1);
  // Story 13-08 — rows picked on this page, or "all matching" (every page).
  // A filter change clears both; a page change keeps only "all matching".
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [allMatching, setAllMatching] = useState(false);
  // Typing doesn't fire a request per keystroke while React is busy.
  const deferredFilters = useDeferredValue(filters);

  const exercises = useAdminExercises(deferredFilters, missing, page);
  const counts = useMissingMediaCounts(deferredFilters);
  const pagination = exercises.data?.pagination;
  const pageItems = exercises.data?.items ?? [];
  const totalMatching = pagination?.totalItems ?? pageItems.length;
  const selected = allMatching ? new Set(pageItems.map((e) => e.id)) : picked;
  const selectedCount = allMatching ? totalMatching : picked.size;
  const wholePageSelected = pageItems.length > 0 && pageItems.every((e) => selected.has(e.id));
  const setHidden = useSetExerciseHidden();
  const setManyHidden = useSetExercisesHidden();

  const clearSelection = () => {
    setPicked(new Set());
    setAllMatching(false);
  };
  const goTo = (next: number) => {
    setPage(next);
    setPicked(new Set());
  };
  const changeSelection = (next: Set<string>) => {
    // Unticking a row while "all matching" drops back to just this page's rows.
    setAllMatching(false);
    setPicked(next);
  };
  const bulkHide = (hidden: boolean) => {
    const what = `${selectedCount.toLocaleString('en-US')} exercises`;
    if (hidden && !window.confirm(`Hide ${what}? They disappear from the iPhone Library, search and the Planner add flow.`)) return;
    const target = allMatching ? { filters, missing } : { ids: [...picked] };
    setManyHidden.mutate({ target, hidden }, { onSuccess: clearSelection });
  };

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
          clearSelection();
        }}
        onMissingChange={(next) => {
          setMissing(next);
          setPage(1);
          clearSelection();
        }}
      />

      {selectedCount > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg bg-zinc-900 px-3 py-2 text-sm text-white" role="toolbar" aria-label="Bulk actions">
          <span className="font-medium">
            {allMatching ? `All ${totalMatching.toLocaleString('en-US')} matching selected` : `${selectedCount} selected`}
          </span>
          {!allMatching && wholePageSelected && totalMatching > pageItems.length && (
            <button type="button" onClick={() => setAllMatching(true)} className="underline">
              Select all {totalMatching.toLocaleString('en-US')} matching exercises
            </button>
          )}
          <button type="button" disabled={setManyHidden.isPending} onClick={() => bulkHide(true)} className="rounded bg-white/10 px-2 py-1 disabled:opacity-40">
            Hide selected
          </button>
          <button type="button" disabled={setManyHidden.isPending} onClick={() => bulkHide(false)} className="rounded bg-white/10 px-2 py-1 disabled:opacity-40">
            Unhide selected
          </button>
          <button type="button" onClick={clearSelection} className="ml-auto underline">
            Clear selection
          </button>
          {setManyHidden.isError && <span role="alert" className="text-red-300">Couldn't update the selection.</span>}
        </div>
      )}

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
        <ExerciseTable
          exercises={exercises.data.items}
          onUnhide={(e) => setHidden.mutate({ id: e.id, hidden: false })}
          selected={selected}
          onSelectedChange={changeSelection}
        />
      )}

      {pagination && pagination.totalPages > 1 && (
        <nav className="flex items-center justify-between text-sm" aria-label="Pagination">
          <button type="button" disabled={page <= 1} onClick={() => goTo(page - 1)} className="rounded border px-3 py-1 disabled:opacity-40">
            Previous
          </button>
          <span>
            Page {pagination.currentPage} of {pagination.totalPages} · {pagination.totalItems.toLocaleString('en-US')} exercises
          </span>
          <button
            type="button"
            disabled={page >= pagination.totalPages}
            onClick={() => goTo(page + 1)}
            className="rounded border px-3 py-1 disabled:opacity-40"
          >
            Next
          </button>
        </nav>
      )}
    </main>
  );
}
