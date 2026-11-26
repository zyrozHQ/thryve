import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { PlannerExerciseCard } from '@/components/cards';
import { Icon } from '@/components/Icon';
import { AppHeader, ConfirmDialog, Fab, OneTimePlanBadge, Segmented, Sheet } from '@/components/ui';
import { datedPlanApi } from '@/core/api/endpoints';
import { DAYS, type DatedPlan, type DayOfWeek, type PlannerExercise } from '@/core/api/types';
import { capitalized, DAY_INFO, parseYmd, shortLabel, todayYmd } from '@/core/dates';
import { targetQuery } from './plannerTarget';

/** One date's plan (Epic 17): edits make it a one-time plan; the menu makes
 * it recurring, moves it, or resets it to the weekly plan. */
export function DatePlannerScreen() {
  const { date = todayYmd() } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const key = ['dated-plan', date];
  const plan = useQuery({ queryKey: key, queryFn: () => datedPlanApi.get(date) });
  const parsed = parseYmd(date);
  const label = parsed ? shortLabel(parsed).toUpperCase() : date;

  const [info, setInfo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [deleting, setDeleting] = useState<PlannerExercise | null>(null);
  const [moving, setMoving] = useState(false);
  const [recurring, setRecurring] = useState(false);

  const setPlan = (update: (p: DatedPlan) => DatedPlan) => queryClient.setQueryData<DatedPlan>(key, (p) => (p ? update(p) : p));
  const refreshAround = () => {
    void queryClient.invalidateQueries({ queryKey: ['workout-today'] });
    void queryClient.invalidateQueries({ queryKey: ['workout-day'] });
    void queryClient.invalidateQueries({ queryKey: ['week-summary'] });
  };

  const update = async (entryId: string, sets: number, reps: number, weight: number | null) => {
    try {
      const updated = await datedPlanApi.update(date, entryId, { sets, reps, ...(weight != null ? { weight } : {}) });
      setPlan((p) => ({ ...p, isOneTime: true, exercises: p.exercises.map((e) => (e.id === entryId ? updated : e)) }));
      refreshAround();
    } catch {
      setError("Couldn't save the change. Try again.");
    }
  };
  const remove = async (entry: PlannerExercise) => {
    setDeleting(null);
    try {
      await datedPlanApi.remove(date, entry.id);
      setPlan((p) => ({ ...p, isOneTime: true, exercises: p.exercises.filter((e) => e.id !== entry.id) }));
      refreshAround();
    } catch {
      setError("Couldn't delete the exercise. Try again.");
    }
  };
  const reset = async () => {
    setConfirmReset(false);
    try {
      await datedPlanApi.reset(date);
      await plan.refetch();
      refreshAround();
    } catch {
      setError("Couldn't reset to the weekly plan. Try again.");
    }
  };

  const exercises = plan.data?.exercises ?? [];
  const isOneTime = plan.data?.isOneTime ?? false;

  return (
    <main className="screen">
      <AppHeader
        back
        title={`PLAN ${label}`}
        trailing={
          isOneTime ? (
            <button className="icon-btn primary-text" onClick={() => setMenu(true)} aria-label="Plan options">
              <Icon name="more" />
            </button>
          ) : undefined
        }
      />
      <div className="pad stack gap-lg" style={{ paddingTop: 'var(--md)', paddingBottom: 96 }}>
        <div className="row">{isOneTime ? <OneTimePlanBadge /> : <span className="label-caps outline-text">WEEKLY PLAN</span>}</div>
        {info ? <span className="body-md volt-text">{info}</span> : null}
        {error ? <span className="body-md error-text">{error}</span> : null}
        {plan.isLoading ? (
          <div className="skeleton" style={{ height: 380 }} />
        ) : exercises.length === 0 ? (
          <div className="empty">
            <Icon name="moonZzz" size={40} />
            <span className="headline-md" style={{ color: 'var(--on-surface)' }}>Rest day</span>
            <span className="body-md muted">Add an exercise to train on this day.</span>
          </div>
        ) : (
          exercises.map((exercise, i) => (
            <PlannerExerciseCard
              key={exercise.id}
              exercise={exercise}
              index={i + 1}
              onUpdate={(s, r, w) => void update(exercise.id, s, r, w)}
              onDelete={() => setDeleting(exercise)}
              onSwap={() => navigate(`/library?${targetQuery({ kind: 'date', date, swap: exercise.id })}`)}
            />
          ))
        )}
      </div>

      <Fab label={`Add an exercise to ${label}`} onClick={() => navigate(`/library?${targetQuery({ kind: 'date', date })}`)} />

      {menu ? (
        <Sheet title={`Plan ${label}`} onClose={() => setMenu(false)}>
          <div className="menu-list">
            <button onClick={() => { setMenu(false); setRecurring(true); }}><Icon name="repeat" size={20} /> Make it recurring…</button>
            <button onClick={() => { setMenu(false); setMoving(true); }}><Icon name="calendar" size={20} /> Move to…</button>
            <button className="destructive" onClick={() => { setMenu(false); setConfirmReset(true); }}><Icon name="undo" size={20} /> Reset to weekly plan</button>
          </div>
        </Sheet>
      ) : null}

      {confirmReset ? (
        <ConfirmDialog title="Reset to the weekly plan?" message="This day's own plan is removed and it shows the weekly plan again." confirmLabel="Reset" destructive onConfirm={() => void reset()} onCancel={() => setConfirmReset(false)} />
      ) : null}
      {deleting ? (
        <ConfirmDialog title={`Delete ${deleting.name}?`} confirmLabel="Delete" destructive onConfirm={() => void remove(deleting)} onCancel={() => setDeleting(null)} />
      ) : null}
      {moving ? (
        <MoveSheet
          label={label}
          onClose={() => setMoving(false)}
          onMove={async (to) => {
            try {
              await datedPlanApi.move(date, to);
              setMoving(false);
              setError(null);
              await plan.refetch();
              refreshAround();
            } catch {
              setError("Couldn't move the plan. Pick today or a later date.");
              setMoving(false);
            }
          }}
        />
      ) : null}
      {recurring ? (
        <RecurringSheet
          initialDay={plan.data?.day ?? 'mon'}
          onClose={() => setRecurring(false)}
          onApply={async (day, mode) => {
            try {
              const result = await datedPlanApi.makeRecurring(date, day, mode);
              let message = `Copied ${result.copied} ${result.copied === 1 ? 'exercise' : 'exercises'} to ${DAY_INFO[result.day].full}'s plan`;
              if (result.skipped > 0) message += ` · skipped ${result.skipped} (already there or hidden)`;
              setInfo(message);
              setError(null);
              setRecurring(false);
              void queryClient.invalidateQueries({ queryKey: ['planner'] });
              refreshAround();
            } catch {
              setError("Couldn't make this plan recurring. Try again.");
              setRecurring(false);
            }
          }}
        />
      ) : null}
    </main>
  );
}

function MoveSheet({ label, onClose, onMove }: { label: string; onClose: () => void; onMove: (to: string) => Promise<void> }) {
  const [to, setTo] = useState(todayYmd());
  const [busy, setBusy] = useState(false);
  return (
    <Sheet
      title="Move to"
      onClose={onClose}
      right={
        <button className="text-btn strong" disabled={busy || !parseYmd(to)} onClick={() => { setBusy(true); void onMove(to).finally(() => setBusy(false)); }}>
          Move
        </button>
      }
    >
      <div className="stack gap-md">
        <input className="field" type="date" min={todayYmd()} value={to} onChange={(e) => setTo(e.target.value)} aria-label="Move to date" id="move-date" />
        <p className="body-md muted" style={{ margin: 0 }}>If that day already has its own plan, it's replaced. {label} goes back to its weekly plan.</p>
      </div>
    </Sheet>
  );
}

function RecurringSheet({ initialDay, onClose, onApply }: { initialDay: DayOfWeek; onClose: () => void; onApply: (day: DayOfWeek, mode: 'add' | 'replace') => Promise<void> }) {
  const [day, setDay] = useState<DayOfWeek>(initialDay);
  const [busy, setBusy] = useState(false);
  const name = DAY_INFO[day].full;
  const run = (mode: 'add' | 'replace') => {
    setBusy(true);
    void onApply(day, mode).finally(() => setBusy(false));
  };
  return (
    <Sheet title="Make it recurring" onClose={onClose}>
      <div className="stack gap-lg">
        <p className="body-md muted" style={{ margin: 0 }}>Copy this day's exercises into a weekday's weekly plan. This day keeps its own plan.</p>
        <Segmented label="Weekday" value={day} onChange={setDay} options={DAYS.map((d) => ({ value: d, label: DAY_INFO[d].abbr }))} />
        <button className="stack gap-xs" disabled={busy} onClick={() => run('add')} style={{ textAlign: 'left', padding: 'var(--md)', borderRadius: 'var(--radius)', background: 'var(--primary)', color: 'var(--on-primary)' }}>
          <span className="headline-md">ADD TO {name}</span>
          <span className="body-md">Append to its plan, skipping exercises it already has.</span>
        </button>
        <button className="stack gap-xs" disabled={busy} onClick={() => run('replace')} style={{ textAlign: 'left', padding: 'var(--md)', borderRadius: 'var(--radius)', background: 'var(--surface-container)' }}>
          <span className="headline-md">REPLACE {name}</span>
          <span className="body-md muted">
            Its plan becomes a copy of this list. Every {capitalized(name)} without its own one-time plan changes, today included if it's a {capitalized(name)}.
          </span>
        </button>
      </div>
    </Sheet>
  );
}
