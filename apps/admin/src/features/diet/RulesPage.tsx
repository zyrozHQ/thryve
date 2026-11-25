import { useState } from 'react';
import { useDietRules, useSaveDietRules } from './api';
import { DietNav } from './DietNav';

/** Story 18-03 — the ordered food rules shown on the iPhone's Diet tab. */
export function RulesPage() {
  const rules = useDietRules();
  const save = useSaveDietRules();
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  const onSave = async (draft: string[]) => {
    try {
      await save.mutateAsync(draft.map((r) => r.trim()).filter(Boolean));
      setMessage({ text: 'Saved.', error: false });
    } catch (e) {
      setMessage({ text: e instanceof Error ? e.message : 'Save failed', error: true });
    }
  };

  return (
    <main className="mx-auto max-w-3xl p-4">
      <DietNav />
      <h1 className="mb-4 text-xl font-semibold">Food rules</h1>
      {rules.isLoading && <p>Loading…</p>}
      {rules.data && <RulesEditor key={rules.dataUpdatedAt} initial={rules.data} saving={save.isPending} onSave={onSave} />}
      {message && (
        <p role={message.error ? 'alert' : 'status'} className={`mt-2 text-sm ${message.error ? 'text-red-600' : 'text-zinc-600'}`}>
          {message.text}
        </p>
      )}
    </main>
  );
}

function RulesEditor({ initial, saving, onSave }: { initial: string[]; saving: boolean; onSave: (rules: string[]) => Promise<void> }) {
  const [draft, setDraft] = useState<string[]>(initial);

  const move = (from: number, to: number) => {
    if (to < 0 || to >= draft.length) return;
    const next = [...draft];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    setDraft(next);
  };

  return (
    <>
      <ol className="flex flex-col gap-2">
        {draft.map((rule, i) => (
          <li key={i} className="flex items-center gap-2">
            <input
              aria-label={`Rule ${i + 1}`}
              className="flex-1 rounded-md border border-zinc-300 px-2 py-1 text-sm"
              value={rule}
              onChange={(e) => setDraft(draft.map((r, j) => (j === i ? e.target.value : r)))}
            />
            <button type="button" aria-label={`Move rule ${i + 1} up`} className="text-sm" disabled={i === 0} onClick={() => move(i, i - 1)}>
              ↑
            </button>
            <button type="button" aria-label={`Move rule ${i + 1} down`} className="text-sm" disabled={i === draft.length - 1} onClick={() => move(i, i + 1)}>
              ↓
            </button>
            <button type="button" aria-label={`Remove rule ${i + 1}`} className="text-sm text-red-600" onClick={() => setDraft(draft.filter((_, j) => j !== i))}>
              ✕
            </button>
          </li>
        ))}
      </ol>
      <div className="mt-3 flex items-center gap-3">
        <button type="button" className="rounded-md border border-zinc-300 px-3 py-1 text-sm" onClick={() => setDraft([...draft, ''])}>
          Add rule
        </button>
        <button type="button" className="rounded-md bg-zinc-900 px-3 py-1 text-sm text-white disabled:opacity-50" disabled={saving} onClick={() => onSave(draft)}>
          Save rules
        </button>
      </div>
    </>
  );
}
