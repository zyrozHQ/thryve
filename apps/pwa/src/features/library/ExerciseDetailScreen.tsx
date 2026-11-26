import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { ExerciseRowCard } from '@/components/cards';
import { Icon } from '@/components/Icon';
import { AppHeader, RemoteImage, Spinner } from '@/components/ui';
import { exercisesApi } from '@/core/api/endpoints';
import { addToTarget, parseTarget, targetExerciseIds, targetLabel, targetQuery, targetQueryKey, targetReturnPath } from '@/features/planner/plannerTarget';

/** An exercise: looping demo video (or image), target muscles, overview,
 * instructions, tips, related exercises — and, from a planner, "Add to …". */
export function ExerciseDetailScreen() {
  const { id = '' } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const target = parseTarget(params);

  const exercise = useQuery({ queryKey: ['exercise', id], queryFn: () => exercisesApi.get(id) });
  const related = useQuery({ queryKey: ['exercise-related', id], queryFn: () => exercisesApi.related(id) });
  const inPlan = useQuery({
    queryKey: target ? ['target-ids', ...targetQueryKey(target)] : ['target-ids', 'none'],
    queryFn: () => (target ? targetExerciseIds(target) : Promise.resolve([])),
    enabled: !!target,
  });
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [videoFailed, setVideoFailed] = useState(false);

  const e = exercise.data;
  const alreadyIn = !!target && !(target.kind === 'date' && target.swap) && (inPlan.data ?? []).includes(id);
  const label = target ? targetLabel(target) : '';
  const ctaTitle = !target ? '' : alreadyIn ? `ALREADY IN ${label}'S PLAN` : target.kind === 'date' && target.swap ? 'SWAP IN' : `ADD TO ${label}'S PLAN`;

  const add = async () => {
    if (!target || alreadyIn) return;
    setAdding(true);
    setAddError(null);
    try {
      await addToTarget(target, id);
      await queryClient.invalidateQueries({ queryKey: targetQueryKey(target) });
      void queryClient.invalidateQueries({ queryKey: ['target-ids'] });
      void queryClient.invalidateQueries({ queryKey: ['workout-today'] });
      void queryClient.invalidateQueries({ queryKey: ['week-summary'] });
      navigate(targetReturnPath(target), { replace: true });
    } catch {
      setAddError("Couldn't add this exercise. Try again.");
    } finally {
      setAdding(false);
    }
  };

  const overview = e?.overview?.trim();
  return (
    <main className="screen">
      <AppHeader back />
      {exercise.isLoading ? (
        <div className="pad"><div className="skeleton" style={{ height: 320 }} /></div>
      ) : !e ? (
        <div className="empty"><span className="body-md">Couldn't load this exercise.</span></div>
      ) : (
        <div className="stack gap-lg">
          <div className="pad stack gap-lg" style={{ paddingTop: 'var(--margin)' }}>
            <div className="row gap-xs" style={{ flexWrap: 'wrap' }}>
              {e.bodyParts.map((b) => <span key={b} className="tag" style={{ padding: '3px var(--sm)' }}>{b}</span>)}
            </div>
            <h1 className="headline-lg balance" style={{ margin: 0 }}>{e.name.toUpperCase()}</h1>

            {e.videoUrl && !videoFailed ? (
              <video
                src={e.videoUrl}
                poster={e.imageUrl ?? undefined}
                autoPlay
                loop
                muted
                playsInline
                controls
                onError={() => setVideoFailed(true)}
                style={{ width: '100%', height: 220, borderRadius: 'var(--radius-card)', background: '#000', objectFit: 'contain' }}
              />
            ) : e.imageUrl ? (
              <div style={{ height: 220, background: 'var(--surface-container)', borderRadius: 'var(--radius-card)', overflow: 'hidden' }}>
                <RemoteImage src={e.imageUrl} alt={e.name} style={{ width: '100%', height: '100%' }} />
              </div>
            ) : (
              <div className="grid-pattern stack center gap-sm outline-text" style={{ height: 220, borderRadius: 'var(--radius-card)' }}>
                <Icon name="image" size={32} />
                <span className="body-md">No media for this exercise</span>
              </div>
            )}

            {e.targetMuscles?.length ? (
              <section className="card-container stack gap-sm">
                <span className="label-caps muted">TARGET MUSCLES</span>
                <div className="row gap-xs" style={{ flexWrap: 'wrap' }}>
                  {e.targetMuscles.map((m) => <span key={m} className="pill pill-muted primary-text">{m}</span>)}
                </div>
              </section>
            ) : null}
            {overview ? <p className="body-md muted" style={{ margin: 0 }}>{overview}</p> : null}
            {e.instructions?.length ? <TextCard title="INSTRUCTIONS" items={e.instructions} numbered /> : null}
            {e.tips?.length ? <TextCard title="KEY TIPS" items={e.tips} /> : null}

            {target ? (
              <div className="stack gap-sm">
                <button className="btn btn-primary btn-block" disabled={alreadyIn || adding} onClick={() => void add()}>
                  {adding ? <Spinner dark /> : ctaTitle}
                </button>
                {addError ? <span className="body-md error-text">{addError}</span> : null}
              </div>
            ) : null}
          </div>

          {related.data?.length ? (
            <section className="stack gap-sm">
              <span className="pad label-caps muted">RELATED EXERCISES</span>
              <div className="stack">
                {related.data.map((r, i) => (
                  <ExerciseRowCard key={r.id} exercise={r} alternate={i % 2 === 0} onClick={() => navigate(`/library/${r.id}${target ? `?${targetQuery(target)}` : ''}`)} />
                ))}
              </div>
            </section>
          ) : null}
        </div>
      )}
    </main>
  );
}

function TextCard({ title, items, numbered }: { title: string; items: string[]; numbered?: boolean }) {
  return (
    <section className="card-container stack gap-sm">
      <span className="label-caps muted">{title}</span>
      {items.map((item, i) => (
        <div key={i} className="row gap-sm" style={{ alignItems: 'baseline' }}>
          <span className="label-caps primary-text" style={{ flex: 'none' }}>{numbered ? `${i + 1}.` : '•'}</span>
          <span className="body-md">{item}</span>
        </div>
      ))}
    </section>
  );
}
