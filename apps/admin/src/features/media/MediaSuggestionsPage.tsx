import { useState } from 'react';
import { useApproveBatch, usePendingSuggestions } from './api';
import { SuggestionRow } from './components/SuggestionRow';

/** Story 13-07 — review the URLs imported by `media-import` (13-06). */
export function MediaSuggestionsPage() {
  const [page, setPage] = useState(1);
  const pending = usePendingSuggestions(page);
  const approveBatch = useApproveBatch();
  const [summary, setSummary] = useState<string | null>(null);
  const items = pending.data?.items ?? [];
  const pagination = pending.data?.pagination;

  async function approveAll() {
    if (!window.confirm(`Approve all ${items.length} suggestions on this page? Exercises that already have that field are skipped.`)) return;
    setSummary(null);
    try {
      const results = await approveBatch.mutateAsync(items.map((s) => s.id));
      const approved = results.filter((r) => r.status === 'approved').length;
      const failed = results.length - approved;
      setSummary(`Approved ${approved}${failed ? ` · ${failed} failed` : ''}`);
    } catch (e) {
      setSummary(e instanceof Error ? e.message : 'Approve all failed');
    }
  }

  return (
    <main className="mx-auto max-w-5xl space-y-4 px-4 py-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Media suggestions</h1>
          {pagination && <p className="text-sm text-zinc-600">{pagination.totalItems.toLocaleString('en-US')} pending</p>}
        </div>
        {items.length > 0 && (
          <button
            type="button"
            onClick={approveAll}
            disabled={approveBatch.isPending}
            className="rounded-lg bg-emerald-700 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
          >
            Approve all on this page
          </button>
        )}
      </header>
      {summary && (
        <p role="status" className="text-sm text-zinc-700">
          {summary}
        </p>
      )}
      {pending.isPending && <p className="text-zinc-500">Loading…</p>}
      {pending.isError && (
        <p role="alert" className="text-red-600">
          Couldn't load suggestions.{' '}
          <button type="button" onClick={() => pending.refetch()} className="underline">
            Retry
          </button>
        </p>
      )}
      {pending.data && items.length === 0 && <p className="text-zinc-500">No pending suggestions</p>}
      {items.length > 0 && (
        <ul className="divide-y divide-zinc-200 rounded-xl bg-white px-4 ring-1 ring-zinc-200">
          {items.map((s) => (
            <SuggestionRow key={s.id} suggestion={s} />
          ))}
        </ul>
      )}
      {pagination && pagination.totalPages > 1 && (
        <nav className="flex items-center justify-between text-sm" aria-label="Pagination">
          <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded border px-3 py-1 disabled:opacity-40">
            Previous
          </button>
          <span>
            Page {pagination.currentPage} of {pagination.totalPages}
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
