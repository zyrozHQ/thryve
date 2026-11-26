import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { PlannerExerciseCard } from '@/components/cards';
import { Icon } from '@/components/Icon';
import { AppHeader, Fab, Sheet, Spinner } from '@/components/ui';
import { plannerApi } from '@/core/api/endpoints';
import { DAYS, type DayOfWeek, type PlannerDay } from '@/core/api/types';
import { capitalized, DAY_INFO, dayOfWeekFor } from '@/core/dates';
import { cloneMessage } from '@/core/domain';
import { targetQuery } from './plannerTarget';

/** Settings › Exercise Planner: the repeating weekly plan, one list per weekday. */
export function WeeklyPlannerScreen() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const day = (DAYS.includes(params.get('day') as DayOfWeek) ? params.get('day') : dayOfWeekFor(new Date())) as DayOfWeek;
  const plan = useQuery({ queryKey: ['planner', day], queryFn: () => plannerApi.day(day) });
  const [showClone, setShowClone] = useState(false);
  const [cloning, setCloning] = useState(false);
  const [cloneMsg, setCloneMsg] = useState<string | null>(null);
  const [cloneErr, setCloneErr] = useState<string | null>(null);
  const dayName = capitalized(DAY_INFO[day].full);

  const selectDay = (d: DayOfWeek) => {
    setCloneMsg(null);
    setCloneErr(null);
    setParams({ day: d }, { replace: true });
  };
  const setDay = (data: PlannerDay) => queryClient.setQueryData(['planner', day], data);

  const update = async (entryId: string, sets: number, reps: number, weight: number | null) => {
    try {
      const updated = await plannerApi.update(day, entryId, { sets, reps, ...(weight != null ? { weight } : {}) });
      if (plan.data) setDay({ ...plan.data, exercises: plan.data.exercises.map((e) => (e.id === entryId ? updated : e)) });
    } catch {
      // Unchanged on failure.
    }
  };
  const remove = async (entryId: string) => {
    try {
      await plannerApi.remove(day, entryId);
      if (plan.data) setDay({ ...plan.data, exercises: plan.data.exercises.filter((e) => e.id !== entryId) });
    } catch {
      // Unchanged on failure.
    }
  };
  const cloneFrom = async (source: DayOfWeek) => {
    setShowClone(false);
    setCloning(true);
    setCloneMsg(null);
    setCloneErr(null);
    try {
      const result = await plannerApi.cloneFrom(day, source);
      setDay({ day, exercises: result.exercises });
      setCloneMsg(cloneMessage(result, source));
    } catch {
      setCloneErr(`Couldn't clone ${capitalized(DAY_INFO[source].full)}. The day is unchanged.`);
    } finally {
      setCloning(false);
    }
  };

  const exercises = plan.data?.exercises ?? [];
  return (
    <main className="screen">
      <AppHeader back trailing={<span className="pill pill-outline">PLAN_MODE</span>} />
      <div className="chip-row" style={{ paddingTop: 'var(--lg)', gap: 'var(--sm)' }} role="tablist" aria-label="Weekday">
        {DAYS.map((d) => (
          <button
            key={d}
            role="tab"
            aria-selected={d === day}
            aria-label={capitalized(DAY_INFO[d].full)}
            onClick={() => selectDay(d)}
            className="label-caps inner-stroke"
            style={{ flex: '1 0 44px', minWidth: 44, maxWidth: 72, height: 80, borderRadius: 'var(--radius-card)', background: d === day ? 'var(--primary)' : 'rgba(30,32,35,0.6)', color: d === day ? 'var(--on-primary)' : 'var(--on-surface-variant)' }}
          >
            {DAY_INFO[d].short}
          </button>
        ))}
      </div>
      <div className="pad stack gap-xs" style={{ padding: 'var(--sm) max(var(--margin), var(--safe-left))' }}>
        <button className="link-btn" style={{ alignSelf: 'flex-start' }} onClick={() => setShowClone(true)} disabled={cloning}>
          {cloning ? <Spinner small /> : <Icon name="copy" size={16} />} CLONE FROM…
        </button>
        {cloneMsg ? <span className="body-md muted">{cloneMsg}</span> : null}
        {cloneErr ? <span className="body-md error-text">{cloneErr}</span> : null}
      </div>

      {plan.isLoading ? (
        <div className="pad"><div className="skeleton" style={{ height: 380 }} /></div>
      ) : exercises.length === 0 ? (
        <div className="empty" style={{ minHeight: '40vh', justifyContent: 'center' }}>
          <Icon name="calendarPlus" size={40} />
          <span className="headline-md" style={{ color: 'var(--on-surface)' }}>No exercises planned for {dayName}</span>
        </div>
      ) : (
        <div className="pad stack gap-lg" style={{ paddingTop: 'var(--sm)' }}>
          {exercises.map((exercise, i) => (
            <PlannerExerciseCard
              key={exercise.id}
              exercise={exercise}
              index={i + 1}
              onUpdate={(s, r, w) => void update(exercise.id, s, r, w)}
              onDelete={() => void remove(exercise.id)}
            />
          ))}
          <span className="headline-lg center outline-text" style={{ opacity: 0.4, padding: 'var(--lg) 0', textAlign: 'center' }}>ZERO_FAILURE</span>
        </div>
      )}

      <Fab label={`Add an exercise to ${dayName}`} onClick={() => navigate(`/library?${targetQuery({ kind: 'weekday', day })}`)} />

      {showClone ? <CloneSheet day={day} onPick={(source) => void cloneFrom(source)} onClose={() => setShowClone(false)} /> : null}
    </main>
  );
}

function CloneSheet({ day, onPick, onClose }: { day: DayOfWeek; onPick: (source: DayOfWeek) => void; onClose: () => void }) {
  const others = DAYS.filter((d) => d !== day);
  const sources = useQuery({
    queryKey: ['planner-clone-sources', day],
    queryFn: async () => Promise.all(others.map(async (d) => ({ day: d, count: (await plannerApi.day(d)).exercises.length }))),
  });
  const dayName = capitalized(DAY_INFO[day].full);
  return (
    <Sheet title={`Clone into ${dayName}`} onClose={onClose}>
      <div className="stack gap-md">
        {sources.isLoading ? (
          <div className="row center" style={{ padding: 'var(--lg)' }}><Spinner /></div>
        ) : sources.isError ? (
          <div className="stack gap-sm">
            <span className="body-md error-text">Couldn't load the other days.</span>
            <button className="text-btn" style={{ alignSelf: 'flex-start' }} onClick={() => void sources.refetch()}>Retry</button>
          </div>
        ) : (
          <div className="menu-list">
            {sources.data?.map((s) => (
              <button key={s.day} disabled={s.count === 0} onClick={() => onPick(s.day)}>
                <span className="grow">{capitalized(DAY_INFO[s.day].full)}</span>
                <span className="body-md outline-text">{s.count} exercise{s.count === 1 ? '' : 's'}</span>
              </button>
            ))}
          </div>
        )}
        <p className="body-md muted" style={{ margin: 0, fontSize: 14 }}>
          Adds that day's exercises to the end of {dayName}, with their sets, reps and weight. Exercises it already has are skipped; nothing is removed.
        </p>
      </div>
    </Sheet>
  );
}
