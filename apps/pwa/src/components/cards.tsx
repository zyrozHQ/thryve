import { useState } from 'react';
import type { Exercise, Habit, PlannerExercise, TodayWorkoutExercise } from '@/core/api/types';
import { scheduleLineCaps } from '@/core/domain';
import { trimNumber } from '@/core/format';
import { HABIT_ICON_NAME, Icon } from './Icon';
import { RemoteImage, Spinner } from './ui';

/** Library row: the name in display type over a faint grayscale demo image. */
export function ExerciseRowCard({ exercise, alternate, onClick }: { exercise: Exercise; alternate: boolean; onClick: () => void }) {
  return (
    <button className={`bleed-row${alternate ? ' alt' : ''}`} onClick={onClick}>
      {exercise.imageUrl ? (
        <div className="bleed-art">
          <RemoteImage src={exercise.imageUrl} alt="" />
        </div>
      ) : null}
      <div className="bleed-text gap-xs">
        <span className="bleed-title">{exercise.name.toUpperCase()}</span>
        <div className="row gap-xs" style={{ flexWrap: 'wrap' }}>
          {exercise.bodyParts.map((tag) => (
            <span key={tag} className="tag">{tag}</span>
          ))}
        </div>
      </div>
    </button>
  );
}

/** Habits list row: streak, name, schedule, note, with the icon bleeding off the edge. */
export function HabitRowCard({ habit, alternate, onClick }: { habit: Habit; alternate: boolean; onClick: () => void }) {
  return (
    <button className={`bleed-row${alternate ? ' alt' : ''}`} onClick={onClick}>
      <span className="bleed-icon">
        <Icon name={HABIT_ICON_NAME[habit.icon]} size={120} strokeWidth={1.5} />
      </span>
      <div className="bleed-text">
        <span className="label-caps volt-text" style={{ marginBottom: 'var(--xs)' }}>
          {habit.repeat === 'once' ? 'ONE TIME' : `STREAK: ${habit.streak} DAYS`}
        </span>
        <span className="bleed-title">{habit.name.toUpperCase()}</span>
        <span className="label-caps muted" style={{ marginTop: 'var(--xs)' }}>{scheduleLineCaps(habit)}</span>
        {habit.note ? <span className="body-md muted">{habit.note}</span> : null}
      </div>
    </button>
  );
}

function StatCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="stack center gap-xs inner-stroke" style={{ flex: 1, padding: 'var(--sm) 0', background: 'var(--surface-container)', borderRadius: 'var(--radius)' }}>
      <span className="label-caps muted">{label}</span>
      <span className="stat-value">{value}</span>
    </div>
  );
}

/** Planner card: photo banner with "Ex 01" and the name, then sets/reps/weight
 * (tap to edit inline) or the cardio summary, then Swap / Delete. */
export function PlannerExerciseCard({
  exercise,
  index,
  onUpdate,
  onDelete,
  onSwap,
}: {
  exercise: PlannerExercise;
  index: number;
  onUpdate: (sets: number, reps: number, weight: number | null) => void;
  onDelete: () => void;
  onSwap?: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [sets, setSets] = useState('');
  const [reps, setReps] = useState('');
  const [weight, setWeight] = useState('');
  const timed = exercise.kind === 'timed' && exercise.summary;

  const begin = () => {
    setSets(String(exercise.sets));
    setReps(String(exercise.reps));
    setWeight(exercise.weight != null ? trimNumber(exercise.weight) : '');
    setEditing(true);
  };
  const commit = () => {
    setEditing(false);
    const s = parseInt(sets, 10);
    const r = parseInt(reps, 10);
    const w = parseFloat(weight);
    onUpdate(Number.isFinite(s) && s > 0 ? s : exercise.sets, Number.isFinite(r) && r > 0 ? r : exercise.reps, Number.isFinite(w) && w > 0 ? w : (exercise.weight ?? null));
  };

  const editCell = (label: string, value: string, set: (v: string) => void, decimal: boolean) => (
    <label className="stack center gap-xs inner-stroke" style={{ flex: 1, minWidth: 0, padding: 'var(--sm) 0', background: 'var(--surface-container)', borderRadius: 'var(--radius)' }}>
      <span className="label-caps muted">{label}</span>
      <input
        className="stat-value"
        inputMode={decimal ? 'decimal' : 'numeric'}
        value={value}
        onChange={(e) => set(e.target.value)}
        style={{ width: '100%', background: 'none', border: 0, textAlign: 'center', color: 'var(--primary)', outline: 'none' }}
        aria-label={label}
      />
    </label>
  );

  return (
    <article className="inner-stroke" style={{ background: 'var(--card-active)', borderRadius: 'var(--radius-card)', overflow: 'hidden' }}>
      <div style={{ position: 'relative', height: 256, background: 'var(--surface-high)' }}>
        <RemoteImage src={exercise.imageUrl} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(17,19,22,0.85), transparent)' }} />
        <div className="stack gap-sm" style={{ position: 'absolute', left: 'var(--md)', right: 'var(--md)', bottom: 'var(--md)' }}>
          <span className="pill pill-outline" style={{ alignSelf: 'flex-start' }}>Ex {String(index).padStart(2, '0')}</span>
          <h3 className="display-lg balance clamp-2" style={{ margin: 0 }}>{exercise.name.toUpperCase()}</h3>
        </div>
      </div>
      <div className="stack gap-md" style={{ padding: 'var(--md)', background: 'var(--card)' }}>
        {editing ? (
          <>
            <div className="row gap-sm">
              {editCell('SETS', sets, setSets, false)}
              {editCell('REPS', reps, setReps, false)}
              {editCell('WEIGHT', weight, setWeight, true)}
            </div>
            <button className="btn btn-primary btn-sm btn-block" onClick={commit}>DONE</button>
          </>
        ) : (
          <>
            {timed ? (
              <div className="stack" style={{ gap: 2 }}>
                <span className="label-caps volt-text">CARDIO</span>
                <span className="body-lg">{exercise.summary}</span>
              </div>
            ) : (
              <button className="row gap-sm" onClick={begin} aria-label={`Edit ${exercise.name}`} style={{ width: '100%' }}>
                <StatCell label="SETS" value={String(exercise.sets)} />
                <StatCell label="REPS" value={String(exercise.reps)} />
                <StatCell label="WEIGHT" value={exercise.weight != null ? trimNumber(exercise.weight) : '—'} />
              </button>
            )}
            <div className="row gap-sm">
              {onSwap ? (
                <button className="btn btn-secondary grow" style={{ boxShadow: 'inset 0 0 0 1px rgba(0,219,233,0.4)', color: 'var(--primary-dim)' }} onClick={onSwap}>SWAP</button>
              ) : null}
              <button className="btn btn-secondary grow" onClick={onDelete}>DELETE</button>
            </div>
          </>
        )}
      </div>
    </article>
  );
}

/** Today's workout row: square demo image, name, Mark as done, then sets/reps/target or cardio. */
export function TodayExerciseRow({
  exercise,
  toggling,
  loadingDetail,
  readOnly,
  showsDoneStatus,
  onToggle,
  onSelect,
}: {
  exercise: TodayWorkoutExercise;
  toggling: boolean;
  loadingDetail: boolean;
  readOnly: boolean;
  showsDoneStatus: boolean;
  onToggle: () => void;
  onSelect: () => void;
}) {
  const timed = exercise.kind === 'timed' && exercise.summary;
  return (
    <article className="stack gap-md" style={{ padding: 'var(--md)', background: 'var(--surface-low)', borderRadius: 'var(--radius-card)', boxShadow: 'inset 0 0 0 1px var(--outline-variant)' }}>
      <button onClick={onSelect} disabled={loadingDetail} aria-label={`${exercise.name} details`} style={{ position: 'relative', aspectRatio: '1', width: '100%', background: 'var(--surface-container)', borderRadius: 'var(--radius)', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--outline)' }}>
        {exercise.imageUrl ? <RemoteImage src={exercise.imageUrl} alt="" style={{ width: '100%', height: '100%' }} /> : <Icon name="dumbbell" size={48} />}
        {loadingDetail ? (
          <span style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Spinner />
          </span>
        ) : null}
      </button>
      <div className="row gap-sm" style={{ alignItems: 'flex-start' }}>
        <button className="headline-md grow balance" style={{ textAlign: 'left' }} onClick={onSelect} disabled={loadingDetail}>
          {exercise.name.toUpperCase()}
        </button>
        {!readOnly ? (
          <button
            className={`pill ${exercise.isDone ? 'pill-outline' : 'pill-primary'}`}
            style={{ padding: '6px var(--md)', color: exercise.isDone ? 'var(--primary-dim)' : 'var(--on-primary-container)' }}
            onClick={onToggle}
            disabled={toggling}
          >
            {toggling ? <Spinner small dark={!exercise.isDone} /> : exercise.isDone ? <Icon name="checkCircle" size={14} /> : null}
            {exercise.isDone ? 'DONE' : 'MARK AS DONE'}
          </button>
        ) : showsDoneStatus ? (
          <span className="pill pill-muted" style={{ padding: '6px var(--md)', color: exercise.isDone ? 'var(--primary-dim)' : 'var(--outline)' }}>
            <Icon name={exercise.isDone ? 'checkCircle' : 'xCircle'} size={14} />
            {exercise.isDone ? 'DONE' : 'NOT DONE'}
          </span>
        ) : null}
      </div>
      <button onClick={onSelect} disabled={loadingDetail} style={{ textAlign: 'left' }}>
        {timed ? (
          <div className="stack">
            <span className="label-caps volt-text">CARDIO</span>
            <span className="body-lg">{exercise.summary}</span>
          </div>
        ) : (
          <div className="row gap-xs" style={{ alignItems: 'flex-start' }}>
            {[
              ['SETS', String(exercise.sets), 'var(--on-surface)'],
              ['REPS', String(exercise.reps), 'var(--on-surface)'],
            ].map(([label, value, color]) => (
              <div key={label} className="stack grow">
                <span className="label-caps muted">{label}</span>
                <span className="stat-value" style={{ color }}>{value}</span>
              </div>
            ))}
            <div className="stack grow">
              <span className="label-caps muted">TARGET</span>
              <span className="stat-value primary-dim-text">
                {exercise.weight != null ? (
                  <>
                    {trimNumber(exercise.weight)}
                    <span style={{ fontSize: 14 }}>kg</span>
                  </>
                ) : (
                  '—'
                )}
              </span>
            </div>
          </div>
        )}
      </button>
    </article>
  );
}
