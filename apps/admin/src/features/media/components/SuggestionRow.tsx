import { useState } from 'react';
import { Link } from 'react-router';
import { ApiError } from '@/core/api/client';
import { useApproveSuggestion, useRejectSuggestion } from '../api';
import { FIELD_FILLED_PROBLEM, type MediaSuggestion } from '../types';

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.problem?.errors?.map((e) => e.message).join('; ') || error.message;
  return error instanceof Error ? error.message : 'Something went wrong';
}

export function SuggestionRow({ suggestion }: { suggestion: MediaSuggestion }) {
  const approve = useApproveSuggestion();
  const reject = useRejectSuggestion();
  const [error, setError] = useState<string | null>(null);
  const name = suggestion.exerciseName ?? 'Unknown exercise';
  const busy = approve.isPending || reject.isPending;

  async function handleApprove() {
    setError(null);
    try {
      await approve.mutateAsync({ id: suggestion.id });
    } catch (e) {
      // Criterion 6 — the exercise already has this field: ask first.
      if (e instanceof ApiError && e.status === 409 && e.problem?.type === FIELD_FILLED_PROBLEM) {
        if (!window.confirm(`${e.message}\n\nReplace the current URL?`)) return;
        try {
          await approve.mutateAsync({ id: suggestion.id, replace: true });
        } catch (retryError) {
          setError(errorMessage(retryError));
        }
        return;
      }
      setError(errorMessage(e));
    }
  }

  async function handleReject() {
    setError(null);
    try {
      await reject.mutateAsync(suggestion.id);
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  return (
    <li className="flex flex-wrap items-start gap-4 py-3">
      <div className="h-24 w-32 shrink-0 overflow-hidden rounded-lg bg-zinc-100 ring-1 ring-zinc-200">
        {suggestion.field === 'image' ? (
          <img src={suggestion.url} alt={`Suggested image for ${name}`} className="h-full w-full object-contain" />
        ) : (
          <video src={suggestion.url} aria-label={`Suggested video for ${name}`} controls muted className="h-full w-full" />
        )}
      </div>
      <div className="min-w-0 flex-1 space-y-1 text-sm">
        <div className="flex items-center gap-2">
          <Link to={`/exercises/${suggestion.exerciseId}`} className="font-medium hover:underline">
            {name}
          </Link>
          <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-xs">{suggestion.field === 'image' ? 'Image' : 'Video'}</span>
        </div>
        <p className="break-all text-zinc-700">{suggestion.url}</p>
        {suggestion.currentUrl && <p className="break-all text-xs text-amber-700">Current: {suggestion.currentUrl}</p>}
        {error && (
          <p role="alert" className="text-red-600">
            {error}
          </p>
        )}
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={handleApprove}
          disabled={busy}
          className="rounded-lg bg-emerald-700 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
        >
          Approve
        </button>
        <button type="button" onClick={handleReject} disabled={busy} className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm disabled:opacity-50">
          Reject
        </button>
      </div>
    </li>
  );
}
