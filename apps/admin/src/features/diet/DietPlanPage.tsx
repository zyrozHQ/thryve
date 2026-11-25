import { useState } from 'react';
import { useDietPlans, useRemoveDietPlan, useSaveDietPlan } from './api';
import { DietNav } from './DietNav';
import { MealEditor, toPayload } from './MealEditor';
import { ownPlan, targetLabel, WEEKDAYS, type DietTarget, type PlanMeal } from './types';

const sameTarget = (a: DietTarget, b: DietTarget) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Story 18-03 — the diet plan: the default day, the seven weekdays and
 * date plans. A weekday or date without its own plan uses the default
 * (date > weekday > default on the iPhone); Copy from default starts one.
 */
export function DietPlanPage() {
  const plans = useDietPlans();
  const save = useSaveDietPlan();
  const remove = useRemoveDietPlan();
  const [target, setTarget] = useState<DietTarget>({ kind: 'default' });
  const [newDate, setNewDate] = useState('');
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  const own = ownPlan(plans.data, target);
  const label = targetLabel(target);

  const choose = (next: DietTarget) => {
    setMessage(null);
    setTarget(next);
  };

  const tabClass = (active: boolean) =>
    `w-full rounded-md px-3 py-1.5 text-left text-sm ${active ? 'bg-zinc-900 text-white' : 'hover:bg-zinc-200'}`;

  return (
    <main className="mx-auto max-w-7xl p-4">
      <DietNav />
      <h1 className="mb-4 text-xl font-semibold">Diet plan</h1>
      {plans.isLoading && <p>Loading…</p>}
      {plans.isError && <p role="alert">Couldn't load the diet plan.</p>}
      {plans.data && (
        <div className="grid grid-cols-[14rem_1fr] gap-6">
          <aside className="flex flex-col gap-1">
            <button type="button" className={tabClass(target.kind === 'default')} onClick={() => choose({ kind: 'default' })}>
              Default day
            </button>
            {WEEKDAYS.map((w) => {
              const has = plans.data.weekdays.some((p) => p.day === w.key);
              return (
                <button key={w.key} type="button" className={tabClass(sameTarget(target, { kind: 'weekday', day: w.key }))} onClick={() => choose({ kind: 'weekday', day: w.key })}>
                  {w.label}
                  {has ? ' · own plan' : ''}
                </button>
              );
            })}
            <p className="mt-3 text-xs font-medium uppercase text-zinc-500">Dates</p>
            {plans.data.dates.map((p) => (
              <button key={p.date} type="button" className={tabClass(sameTarget(target, { kind: 'date', date: p.date ?? '' }))} onClick={() => choose({ kind: 'date', date: p.date ?? '' })}>
                {p.date}
              </button>
            ))}
            <div className="mt-1 flex gap-1">
              <input type="date" aria-label="New date plan" className="min-w-0 flex-1 rounded-md border border-zinc-300 px-2 py-1 text-sm" value={newDate} onChange={(e) => setNewDate(e.target.value)} />
              <button type="button" className="rounded-md border border-zinc-300 px-2 text-sm" disabled={!/^\d{4}-\d{2}-\d{2}$/.test(newDate)} onClick={() => choose({ kind: 'date', date: newDate })}>
                Open date
              </button>
            </div>
          </aside>

          <section aria-label={`${label} plan`}>
            <div className="mb-3 flex items-center gap-3">
              <h2 className="text-lg font-semibold">{label}</h2>
              {own && target.kind !== 'default' && (
                <button
                  type="button"
                  className="text-sm text-red-600"
                  aria-label={`Remove ${label} plan`}
                  onClick={async () => {
                    try {
                      await remove.mutateAsync(target);
                      setMessage({ text: `${label} plan removed.`, error: false });
                    } catch (e) {
                      setMessage({ text: e instanceof Error ? e.message : 'Remove failed', error: true });
                    }
                  }}
                >
                  Remove plan
                </button>
              )}
            </div>

            <PlanEditor
              key={`${JSON.stringify(target)}:${plans.dataUpdatedAt}`}
              target={target}
              label={label}
              saved={own?.meals ?? null}
              defaultMeals={plans.data.default?.meals ?? []}
              saving={save.isPending}
              onSave={async (meals) => {
                try {
                  await save.mutateAsync({ target, meals: toPayload(meals) });
                  setMessage({ text: 'Saved.', error: false });
                } catch (e) {
                  setMessage({ text: e instanceof Error ? e.message : 'Save failed', error: true });
                }
              }}
            />
            {message && (
              <p role={message.error ? 'alert' : 'status'} className={`mt-2 text-sm ${message.error ? 'text-red-600' : 'text-zinc-600'}`}>
                {message.text}
              </p>
            )}
          </section>
        </div>
      )}
    </main>
  );
}

/** Copies of meals without ids — a new plan's meals get their own. */
function withoutIds(meals: PlanMeal[]): PlanMeal[] {
  return meals.map((m) => ({ time: m.time, name: m.name, prepNote: m.prepNote, options: m.options.map((o) => ({ ...o })) }));
}

/**
 * One target's editor, remounted (by key) whenever the target or the saved
 * plans change, so it always starts from what's saved.
 */
function PlanEditor({
  target,
  label,
  saved,
  defaultMeals,
  saving,
  onSave,
}: {
  target: DietTarget;
  label: string;
  saved: PlanMeal[] | null;
  defaultMeals: PlanMeal[];
  saving: boolean;
  onSave: (meals: PlanMeal[]) => Promise<void>;
}) {
  const [draft, setDraft] = useState<PlanMeal[] | null>(() =>
    saved ? saved.map((m) => ({ ...m, options: m.options.map((o) => ({ ...o })) })) : target.kind === 'default' ? [] : null,
  );

  if (draft === null) {
    return (
      <div className="flex flex-col items-start gap-2 rounded-xl border border-dashed border-zinc-300 p-4">
        <p>{label} uses the default day.</p>
        <div className="flex gap-2">
          <button type="button" className="rounded-md bg-emerald-700 px-3 py-1 text-sm text-white" onClick={() => setDraft(withoutIds(defaultMeals))}>
            Copy from default
          </button>
          <button type="button" className="rounded-md border border-zinc-300 px-3 py-1 text-sm" onClick={() => setDraft([])}>
            Start empty
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <MealEditor meals={draft} onChange={setDraft} />
      <div className="mt-4 flex items-center gap-3">
        <button type="button" className="rounded-md bg-zinc-900 px-4 py-1.5 text-sm text-white disabled:opacity-50" aria-label={`Save ${label}`} disabled={saving} onClick={() => onSave(draft)}>
          Save
        </button>
      </div>
    </>
  );
}
