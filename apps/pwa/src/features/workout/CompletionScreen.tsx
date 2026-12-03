import { useLocation, useNavigate } from 'react-router';
import { Icon } from '@/components/Icon';
import type { WorkoutCompletionSummary } from '@/core/api/types';

/** Shown after Complete Workout: the count and today's selfie. */
export function CompletionScreen() {
  const navigate = useNavigate();
  const summary = (useLocation().state as WorkoutCompletionSummary | null) ?? { exerciseCount: 0 };
  return (
    <main className="screen no-tabbar pad stack center gap-lg" style={{ minHeight: '100dvh', paddingTop: 'calc(var(--safe-top) + var(--lg))' }}>
      <span className="spacer" />
      <Icon name="checkCircle" size={72} className="volt-text" />
      <h1 className="display-lg" style={{ margin: 0 }}>WORKOUT COMPLETE</h1>
      <div className="card-container stack center" style={{ width: '100%', gap: 2 }}>
        <span className="stat-value primary-text">{summary.exerciseCount}</span>
        <span className="label-caps muted">EXERCISES COMPLETED</span>
        {summary.skippedCount ? (
          <span className="body-md muted">{summary.exerciseCount - summary.skippedCount} done · {summary.skippedCount} skipped</span>
        ) : null}
      </div>
      {summary.selfieUrl ? <img src={summary.selfieUrl} alt="Workout selfie" style={{ maxHeight: 320, borderRadius: 'var(--radius-lg)', objectFit: 'contain' }} /> : null}
      <span className="spacer" />
      <button className="btn btn-primary btn-block" onClick={() => navigate('/workout', { replace: true })}>DONE</button>
    </main>
  );
}
