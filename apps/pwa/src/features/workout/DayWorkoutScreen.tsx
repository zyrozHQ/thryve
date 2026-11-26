import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { TodayExerciseRow } from '@/components/cards';
import { Icon } from '@/components/Icon';
import { AppHeader, OneTimePlanBadge, Spinner } from '@/components/ui';
import { workoutApi } from '@/core/api/endpoints';
import type { TodayWorkoutExercise, TodayWorkoutSession } from '@/core/api/types';
import { capitalized, DAY_INFO, longLabel, parseYmd, startOfDay, todayYmd } from '@/core/dates';
import { toJpeg } from '@/core/image';

/** Today's workout (mark done, selfie, complete) — or, for another date, the
 * same list read-only (`/workout/day/:date`). */
export function DayWorkoutScreen() {
  const { date: dateParam } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const viewedDate = dateParam ? parseYmd(dateParam) : null;
  const isToday = !dateParam || dateParam === todayYmd();
  const readOnly = !isToday;
  const showsDoneStatus = isToday || (viewedDate ? viewedDate < startOfDay(new Date()) : true);
  const key = isToday ? ['workout-today'] : ['workout-day', dateParam];

  const session = useQuery({ queryKey: key, queryFn: () => (isToday ? workoutApi.today() : workoutApi.day(dateParam as string)) });
  const [toggling, setToggling] = useState<Set<string>>(new Set());
  const [loadingDetail, setLoadingDetail] = useState<string | null>(null);
  const [completing, setCompleting] = useState(false);
  const [completeError, setCompleteError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [selfieError, setSelfieError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const exercises = session.data?.exercises ?? [];
  const canComplete = !readOnly && exercises.length > 0 && exercises.every((e) => e.isDone);
  const count = exercises.length;
  const word = count === 1 ? 'exercise' : 'exercises';
  const subtitle = readOnly && viewedDate
    ? `${longLabel(viewedDate)} — ${count} ${word} ${showsDoneStatus ? 'planned' : 'coming up'}. View only.`
    : `It's ${capitalized(DAY_INFO[session.data?.day ?? 'mon'].full)} — ${count} ${word} on deck.`;
  const heroTitle = readOnly ? (showsDoneStatus ? 'PAST WORKOUT' : 'UPCOMING WORKOUT') : "TODAY'S WORKOUT";

  const toggleDone = async (exercise: TodayWorkoutExercise) => {
    if (readOnly || toggling.has(exercise.exerciseId)) return;
    setToggling((s) => new Set(s).add(exercise.exerciseId));
    try {
      const updated = await workoutApi.setDone(exercise.exerciseId, !exercise.isDone);
      queryClient.setQueryData<TodayWorkoutSession>(key, (s) => (s ? { ...s, exercises: s.exercises.map((e) => (e.exerciseId === exercise.exerciseId ? { ...e, ...updated } : e)) } : s));
      void queryClient.invalidateQueries({ queryKey: ['week-summary'] });
    } catch {
      // Unchanged on failure, like the iPhone.
    } finally {
      setToggling((s) => {
        const next = new Set(s);
        next.delete(exercise.exerciseId);
        return next;
      });
    }
  };

  const openDetail = (exercise: TodayWorkoutExercise) => {
    setLoadingDetail(exercise.exerciseId);
    navigate(`/library/${exercise.exerciseId}?from=today`);
  };

  const complete = async () => {
    if (!canComplete || completing) return;
    setCompleting(true);
    try {
      const summary = await workoutApi.complete();
      setCompleteError(null);
      void queryClient.invalidateQueries({ queryKey: ['week-summary'] });
      navigate('/workout/complete', { state: summary, replace: true });
    } catch {
      setCompleteError("Couldn't complete the workout. Try again.");
    } finally {
      setCompleting(false);
    }
  };

  const onPhoto = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    setSelfieError(null);
    try {
      const url = await workoutApi.uploadSelfie(await toJpeg(file));
      queryClient.setQueryData<TodayWorkoutSession>(key, (s) => (s ? { ...s, selfieUrl: url } : s));
    } catch {
      setSelfieError("Couldn't save your selfie. Try again.");
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  return (
    <main className="screen" style={{ paddingBottom: canComplete || (!readOnly && count > 0) ? 'calc(var(--tabbar-height) + var(--safe-bottom) + 120px)' : undefined }}>
      <AppHeader
        back
        title={readOnly ? 'WORKOUT' : "TODAY'S WORKOUTS"}
        trailing={
          !readOnly ? (
            <button className="stack center primary-text" style={{ minWidth: 44, minHeight: 44 }} onClick={() => fileInput.current?.click()} disabled={uploading} aria-label="Take a workout selfie">
              <Icon name="camera" size={22} />
              <span className="label-caps" style={{ fontSize: 9, lineHeight: '10px' }}>SELFIE</span>
            </button>
          ) : undefined
        }
      />
      <input ref={fileInput} type="file" accept="image/*" capture="user" hidden onChange={(e) => void onPhoto(e.target.files?.[0])} />
      <div className="pad stack gap-lg" style={{ paddingTop: 'var(--md)' }}>
        <div className="stack gap-xs">
          <h2 className="display-lg balance" style={{ margin: 0 }}>{heroTitle}</h2>
          <p className="body-md muted" style={{ margin: 0 }}>{session.isLoading ? 'Loading…' : subtitle}</p>
          {session.data?.isOneTime || !readOnly ? (
            <div className="row gap-sm" style={{ paddingTop: 'var(--xs)' }}>
              {session.data?.isOneTime ? <OneTimePlanBadge /> : null}
              <span className="spacer" />
              {!readOnly ? (
                <button className="link-btn" onClick={() => navigate(`/plan/${todayYmd()}`)}>
                  <Icon name="editSquare" size={16} /> EDIT TODAY'S PLAN
                </button>
              ) : null}
            </div>
          ) : null}
          {uploading ? (
            <span className="row gap-xs muted body-md"><Spinner small /> Saving selfie…</span>
          ) : selfieError ? (
            <span className="body-md error-text">{selfieError}</span>
          ) : session.data?.selfieUrl ? (
            <span className="row gap-sm">
              <img src={session.data.selfieUrl} alt="Workout selfie" className="thumb" style={{ width: 44, height: 44 }} />
              <span className="body-md muted">{readOnly ? 'Selfie from this day' : 'Selfie saved — tap Selfie to replace it'}</span>
            </span>
          ) : null}
        </div>

        {session.isLoading ? (
          <div className="skeleton" style={{ height: 420 }} />
        ) : count === 0 ? (
          <div className="empty">
            <Icon name="moonZzz" size={40} />
            <span className="body-md">Rest day — nothing scheduled</span>
          </div>
        ) : (
          <div className="stack gap-md">
            {exercises.map((exercise) => (
              <TodayExerciseRow
                key={exercise.id}
                exercise={exercise}
                toggling={toggling.has(exercise.exerciseId)}
                loadingDetail={loadingDetail === exercise.exerciseId}
                readOnly={readOnly}
                showsDoneStatus={showsDoneStatus}
                onToggle={() => void toggleDone(exercise)}
                onSelect={() => openDetail(exercise)}
              />
            ))}
          </div>
        )}
      </div>

      {!readOnly && count > 0 ? (
        <div className="pad stack gap-xs" style={{ position: 'fixed', left: 0, right: 0, bottom: 'calc(var(--tabbar-height) + var(--safe-bottom))', paddingTop: 'var(--md)', paddingBottom: 'var(--md)', background: 'rgba(17,19,22,0.95)', zIndex: 15, maxWidth: 560, margin: '0 auto' }}>
          {completeError ? <span className="body-md error-text">{completeError}</span> : null}
          <button className="btn btn-primary btn-block" disabled={!canComplete || completing} onClick={() => void complete()}>
            {completing ? <Spinner dark /> : 'COMPLETE WORKOUT'}
          </button>
        </div>
      ) : null}
    </main>
  );
}
