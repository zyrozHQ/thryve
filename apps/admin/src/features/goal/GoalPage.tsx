import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { apiGet, apiPut } from '@/core/api/client';

/** Story 19-03 — the goal's API shapes. */
export interface Goal {
  startDate: string;
  startWeightKg: number;
  targetDate: string;
  targetWeightKg: number;
  weighInDay: string;
  checkpoints: { date: string; targetKg: number }[];
  progress: {
    latestWeighIn: { date: string; weightKg: number } | null;
    checkpoint: { date: string; targetKg: number } | null;
    onTrack: boolean | null;
    behindKg: number | null;
    daysLeft: number;
  };
}

interface WeightLog {
  date: string;
  weightKg: number;
  waistCm?: number;
}

type GoalInput = Pick<Goal, 'startDate' | 'startWeightKg' | 'targetDate' | 'targetWeightKg' | 'weighInDay'> & { checkpoints?: Goal['checkpoints'] };

const DAYS = [
  ['mon', 'Monday'],
  ['tue', 'Tuesday'],
  ['wed', 'Wednesday'],
  ['thu', 'Thursday'],
  ['fri', 'Friday'],
  ['sat', 'Saturday'],
  ['sun', 'Sunday'],
] as const;

const input = 'rounded-md border border-zinc-300 px-2 py-1 text-sm';

/**
 * Story 19-03 — the weight goal: start and target, the weigh-in day, the
 * weekly checkpoints (filled in a straight line by the server, editable
 * here) next to the logged weights and waist, the status and a chart.
 */
export function GoalPage() {
  const client = useQueryClient();
  const goal = useQuery({ queryKey: ['goal'], queryFn: async () => (await apiGet<Goal | null>('/goal')).data });
  const from = goal.data?.startDate;
  const logs = useQuery({
    queryKey: ['weight-logs', from],
    enabled: !!from,
    queryFn: async () => (await apiGet<WeightLog[]>('/weight-logs', { query: { from } })).data,
  });
  const save = useMutation({
    mutationFn: async (body: GoalInput) => (await apiPut<Goal>('/admin/goal', body)).data,
    onSuccess: () => client.invalidateQueries({ queryKey: ['goal'] }),
  });
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  const submit = async (body: GoalInput) => {
    try {
      await save.mutateAsync(body);
      setMessage({ text: 'Saved.', error: false });
    } catch (e) {
      setMessage({ text: e instanceof Error ? e.message : 'Save failed', error: true });
    }
  };

  return (
    <main className="mx-auto max-w-5xl p-4">
      <h1 className="mb-4 text-xl font-semibold">Goal</h1>
      {goal.isLoading && <p>Loading…</p>}
      {goal.isError && <p role="alert">Couldn't load the goal.</p>}
      {goal.isSuccess && (
        <>
          {goal.data === null && <p className="mb-2 text-zinc-600">No goal yet.</p>}
          <GoalForm key={JSON.stringify(goal.data ?? {})} goal={goal.data} saving={save.isPending} onSave={submit} />
          {message && (
            <p role={message.error ? 'alert' : 'status'} className={`mt-2 text-sm ${message.error ? 'text-red-600' : 'text-zinc-600'}`}>
              {message.text}
            </p>
          )}
          {goal.data && (
            <>
              <Status goal={goal.data} />
              <GoalChart goal={goal.data} logs={logs.data ?? []} />
              <Checkpoints key={JSON.stringify(goal.data.checkpoints)} goal={goal.data} logs={logs.data ?? []} saving={save.isPending} onSave={submit} />
            </>
          )}
        </>
      )}
    </main>
  );
}

function GoalForm({ goal, saving, onSave }: { goal: Goal | null; saving: boolean; onSave: (body: GoalInput) => void }) {
  const [form, setForm] = useState({
    startDate: goal?.startDate ?? '',
    startWeightKg: goal ? String(goal.startWeightKg) : '',
    targetDate: goal?.targetDate ?? '',
    targetWeightKg: goal ? String(goal.targetWeightKg) : '',
    weighInDay: goal?.weighInDay ?? 'wed',
  });
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(form.startDate) && /^\d{4}-\d{2}-\d{2}$/.test(form.targetDate) && Number(form.startWeightKg) > 0 && Number(form.targetWeightKg) > 0;
  return (
    <section aria-label="Goal settings" className="flex flex-wrap items-end gap-3 rounded-xl border border-zinc-200 bg-white p-3">
      <label className="flex flex-col text-xs">
        Start date
        <input aria-label="Start date" type="date" className={input} value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
      </label>
      <label className="flex flex-col text-xs">
        Start weight (kg)
        <input aria-label="Start weight (kg)" type="number" step="0.1" className={`${input} w-24`} value={form.startWeightKg} onChange={(e) => setForm({ ...form, startWeightKg: e.target.value })} />
      </label>
      <label className="flex flex-col text-xs">
        Target date
        <input aria-label="Target date" type="date" className={input} value={form.targetDate} onChange={(e) => setForm({ ...form, targetDate: e.target.value })} />
      </label>
      <label className="flex flex-col text-xs">
        Target weight (kg)
        <input aria-label="Target weight (kg)" type="number" step="0.1" className={`${input} w-24`} value={form.targetWeightKg} onChange={(e) => setForm({ ...form, targetWeightKg: e.target.value })} />
      </label>
      <label className="flex flex-col text-xs">
        Weigh-in day
        <select aria-label="Weigh-in day" className={input} value={form.weighInDay} onChange={(e) => setForm({ ...form, weighInDay: e.target.value })}>
          {DAYS.map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <button
        type="button"
        className="rounded-md bg-zinc-900 px-3 py-1.5 text-sm text-white disabled:opacity-50"
        disabled={!valid || saving}
        title="Refills the weekly checkpoints in a straight line"
        onClick={() =>
          onSave({ startDate: form.startDate, startWeightKg: Number(form.startWeightKg), targetDate: form.targetDate, targetWeightKg: Number(form.targetWeightKg), weighInDay: form.weighInDay })
        }
      >
        Save goal
      </button>
    </section>
  );
}

function Status({ goal }: { goal: Goal }) {
  const p = goal.progress;
  return (
    <p className="mt-3 flex gap-4 text-sm">
      {p.onTrack !== null && <span className={p.onTrack ? 'font-semibold text-emerald-700' : 'font-semibold text-red-600'}>{p.onTrack ? 'On track' : `${p.behindKg} kg behind`}</span>}
      {p.latestWeighIn && (
        <span className="text-zinc-600">
          Latest {p.latestWeighIn.weightKg} kg on {p.latestWeighIn.date}
          {p.checkpoint ? ` · target ${p.checkpoint.targetKg} kg` : ''}
        </span>
      )}
      <span className="text-zinc-600">{p.daysLeft} days left</span>
    </p>
  );
}

/** Targets (dashed) and logged weights on one simple line chart. */
function GoalChart({ goal, logs }: { goal: Goal; logs: WeightLog[] }) {
  const targets = [{ date: goal.startDate, kg: goal.startWeightKg }, ...goal.checkpoints.map((c) => ({ date: c.date, kg: c.targetKg }))];
  const actual = [...logs].sort((a, b) => a.date.localeCompare(b.date)).map((l) => ({ date: l.date, kg: l.weightKg }));
  const all = [...targets, ...actual];
  const t0 = new Date(`${goal.startDate}T12:00:00`).getTime();
  const t1 = new Date(`${goal.targetDate}T12:00:00`).getTime();
  const kgs = all.map((p) => p.kg);
  const lo = Math.min(...kgs) - 0.5;
  const hi = Math.max(...kgs) + 0.5;
  const W = 800;
  const H = 200;
  const x = (date: string) => ((new Date(`${date}T12:00:00`).getTime() - t0) / Math.max(1, t1 - t0)) * W;
  const y = (kg: number) => H - ((kg - lo) / Math.max(0.1, hi - lo)) * H;
  const line = (pts: { date: string; kg: number }[]) => pts.map((p) => `${x(p.date).toFixed(1)},${y(p.kg).toFixed(1)}`).join(' ');
  return (
    <svg role="img" aria-label="Goal chart" viewBox={`0 0 ${W} ${H}`} className="mt-3 h-48 w-full rounded-xl border border-zinc-200 bg-white">
      <polyline points={line(targets)} fill="none" stroke="#059669" strokeWidth="2" strokeDasharray="6 6" />
      <polyline points={line(actual)} fill="none" stroke="#0891b2" strokeWidth="2.5" />
      {actual.map((p) => (
        <circle key={p.date} cx={x(p.date)} cy={y(p.kg)} r="3" fill="#0891b2" />
      ))}
    </svg>
  );
}

function Checkpoints({ goal, logs, saving, onSave }: { goal: Goal; logs: WeightLog[]; saving: boolean; onSave: (body: GoalInput) => void }) {
  const [targets, setTargets] = useState(goal.checkpoints.map((c) => String(c.targetKg)));
  const byDate = new Map(logs.map((l) => [l.date, l]));
  return (
    <section className="mt-4">
      <table aria-label="Checkpoints" className="w-full text-left text-sm">
        <thead className="text-xs uppercase text-zinc-500">
          <tr>
            <th className="py-1">Weigh-in</th>
            <th>Target (kg)</th>
            <th>Logged (kg)</th>
            <th>Waist (cm)</th>
          </tr>
        </thead>
        <tbody>
          {goal.checkpoints.map((c, i) => {
            const log = byDate.get(c.date);
            return (
              <tr key={c.date} aria-label={c.date} className="border-t border-zinc-200">
                <td className="py-1">{c.date}</td>
                <td>
                  <input
                    aria-label={`Target for ${c.date}`}
                    type="number"
                    step="0.1"
                    className={`${input} w-24`}
                    value={targets[i]}
                    onChange={(e) => setTargets(targets.map((t, j) => (j === i ? e.target.value : t)))}
                  />
                </td>
                <td className={log && log.weightKg > Number(targets[i]) ? 'text-red-600' : ''}>{log ? log.weightKg : '—'}</td>
                <td>{log?.waistCm ?? '—'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <button
        type="button"
        className="mt-2 rounded-md border border-zinc-300 px-3 py-1 text-sm disabled:opacity-50"
        disabled={saving}
        onClick={() =>
          onSave({
            startDate: goal.startDate,
            startWeightKg: goal.startWeightKg,
            targetDate: goal.targetDate,
            targetWeightKg: goal.targetWeightKg,
            weighInDay: goal.weighInDay,
            checkpoints: goal.checkpoints.map((c, i) => ({ date: c.date, targetKg: Number(targets[i]) })),
          })
        }
      >
        Save checkpoints
      </button>
    </section>
  );
}
