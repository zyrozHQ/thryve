import { useState } from 'react';
import { useDeleteHabit, useHabitHistory, useHabits, useSaveHabit } from './api';
import { blankHabit, HabitForm, habitToInput } from './HabitForm';
import { GROUPS, scheduleLine, type Habit, type HabitInput } from './types';

const STATUS_STYLE: Record<string, string> = {
  done: 'bg-emerald-500',
  missed: 'bg-red-400',
  pending: 'bg-amber-300',
  not_due: 'bg-zinc-200',
};

/**
 * Story 19-02 — the habits the iPhone tracks, set up from the laptop:
 * grouped (Daily, Supplements, Health, Other), each with its schedule,
 * reminder, streak and the last 7 days; create, edit, delete.
 */
export function HabitsPage() {
  const habits = useHabits();
  const save = useSaveHabit();
  const remove = useDeleteHabit();
  const [editing, setEditing] = useState<{ id?: string; initial: HabitInput; title: string } | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  const onSave = async (input: HabitInput) => {
    try {
      await save.mutateAsync({ id: editing?.id, input });
      setMessage({ text: `Saved ${input.name}. The iPhone picks it up on its next refresh.`, error: false });
      setEditing(null);
    } catch (e) {
      setMessage({ text: e instanceof Error ? e.message : 'Save failed', error: true });
    }
  };

  const onDelete = async (habit: Habit) => {
    try {
      await remove.mutateAsync(habit.id);
      setConfirming(null);
      setMessage({ text: `Deleted ${habit.name}.`, error: false });
    } catch (e) {
      setMessage({ text: e instanceof Error ? e.message : 'Delete failed', error: true });
    }
  };

  return (
    <main className="mx-auto max-w-7xl p-4">
      <div className="mb-4 flex items-center">
        <h1 className="text-xl font-semibold">Habits</h1>
        <button type="button" className="ml-auto rounded-md bg-emerald-700 px-3 py-1 text-sm text-white" onClick={() => setEditing({ initial: blankHabit(), title: 'New habit' })}>
          New habit
        </button>
      </div>
      {editing && <HabitForm key={editing.id ?? 'new'} initial={editing.initial} title={editing.title} saving={save.isPending} onSave={onSave} onCancel={() => setEditing(null)} />}
      {message && (
        <p role={message.error ? 'alert' : 'status'} className={`mb-2 text-sm ${message.error ? 'text-red-600' : 'text-zinc-600'}`}>
          {message.text}
        </p>
      )}
      {habits.isLoading && <p>Loading…</p>}
      {habits.isError && <p role="alert">Couldn't load habits.</p>}
      {habits.data?.length === 0 && <p className="text-zinc-600">No habits yet.</p>}
      {GROUPS.map((group) => {
        const members = (habits.data ?? []).filter((h) => (h.group ?? 'daily') === group.key);
        if (members.length === 0) return null;
        return (
          <section key={group.key} aria-label={group.label} className="mb-4">
            <h2 className="mb-1 text-xs font-medium uppercase text-zinc-500">{group.label}</h2>
            <ul className="flex flex-col gap-1">
              {members.map((h) => (
                <li key={h.id} className="flex items-center gap-3 rounded-lg border border-zinc-200 bg-white px-3 py-2">
                  <div className="min-w-0 flex-1">
                    <div className="font-medium">{h.name}</div>
                    {h.note && <div className="text-sm text-emerald-700">{h.note}</div>}
                    <div className="text-xs text-zinc-500">{scheduleLine(h)}</div>
                  </div>
                  {h.repeat !== 'once' && <span className="text-xs text-zinc-600">Streak {h.streak}</span>}
                  <HistoryStrip id={h.id} />
                  {confirming === h.id ? (
                    <span className="flex items-center gap-2 text-xs">
                      <span>Deleting removes its history.</span>
                      <button type="button" className="text-red-600 underline" aria-label={`Confirm delete ${h.name}`} onClick={() => onDelete(h)}>
                        Delete
                      </button>
                      <button type="button" className="underline" onClick={() => setConfirming(null)}>
                        Keep
                      </button>
                    </span>
                  ) : (
                    <span className="flex gap-2 text-xs">
                      <button type="button" className="underline" aria-label={`Edit ${h.name}`} onClick={() => setEditing({ id: h.id, initial: habitToInput(h), title: `Edit ${h.name}` })}>
                        Edit
                      </button>
                      <button type="button" className="text-red-600" aria-label={`Delete ${h.name}`} onClick={() => setConfirming(h.id)}>
                        Delete
                      </button>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </main>
  );
}

function HistoryStrip({ id }: { id: string }) {
  const history = useHabitHistory(id);
  return (
    <span className="flex gap-0.5" aria-label="Last 7 days">
      {history.data?.map((d) => (
        <span key={d.date} aria-label={`${d.date}: ${d.status.replace('_', ' ')}`} title={`${d.date}: ${d.status.replace('_', ' ')}`} className={`h-3 w-3 rounded-sm ${STATUS_STYLE[d.status] ?? 'bg-zinc-200'}`} />
      ))}
    </span>
  );
}
