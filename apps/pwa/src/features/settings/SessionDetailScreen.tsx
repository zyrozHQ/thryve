import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router';
import { AppHeader, Spinner } from '@/components/ui';
import { workoutApi } from '@/core/api/endpoints';

/** One completed workout from the diary: name, category, time, count, selfie. */
export function SessionDetailScreen() {
  const { id = '' } = useParams();
  const detail = useQuery({ queryKey: ['session', id], queryFn: () => workoutApi.session(id) });
  const d = detail.data;
  return (
    <main className="screen">
      <AppHeader back />
      {detail.isLoading ? (
        <div className="row center" style={{ paddingTop: 'var(--xl)' }}><Spinner /></div>
      ) : !d ? (
        <div className="empty"><span className="body-md">Couldn't load this workout.</span></div>
      ) : (
        <div className="pad stack gap-lg" style={{ paddingTop: 'var(--margin)' }}>
          <div className="stack center gap-xs">
            <h1 className="headline-lg center" style={{ margin: 0 }}>{d.name.toUpperCase()}</h1>
            <span className="pill" style={{ background: 'rgba(0,240,255,0.3)', color: 'var(--on-surface)' }}>{d.category}</span>
            <span className="label-caps muted">{d.date} · {d.time}</span>
          </div>
          <div className="card-container stack center" style={{ gap: 2 }}>
            <span className="stat-value primary-text">{d.exerciseCount}</span>
            <span className="label-caps muted">EXERCISES</span>
          </div>
          {d.selfieUrl ? <img src={d.selfieUrl} alt="Workout selfie" style={{ maxHeight: 320, borderRadius: 'var(--radius-lg)', objectFit: 'contain', alignSelf: 'center' }} /> : null}
        </div>
      )}
    </main>
  );
}
