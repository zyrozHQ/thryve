import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { TodayExerciseRow } from '@/components/cards';
import { Icon } from '@/components/Icon';
import { AppHeader, OneTimePlanBadge, Sheet, Spinner } from '@/components/ui';
import { workoutApi } from '@/core/api/endpoints';
import type { TodayWorkoutExercise, TodayWorkoutSession } from '@/core/api/types';
import { capitalized, DAY_INFO, longLabel, parseYmd, startOfDay, todayYmd } from '@/core/dates';
import { exerciseStatus } from '@/core/domain';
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
  // Story 20-01 — the reason sheet, and the menu on a SKIPPED pill.
  const [skipping, setSkipping] = useState<TodayWorkoutExercise | null>(null);
  const [skippedMenu, setSkippedMenu] = useState<TodayWorkoutExercise | null>(null);

  const exercises = session.data?.exercises ?? [];
  // Story 20-01 — every exercise done or skipped.
  const canComplete = !readOnly && exercises.length > 0 && exercises.every((e) => exerciseStatus(e) !== 'open');
  const count = exercises.length;
  const word = count === 1 ? 'exercise' : 'exercises';
  const subtitle = readOnly && viewedDate
    ? `${longLabel(viewedDate)} — ${count} ${word} ${showsDoneStatus ? 'planned' : 'coming up'}. View only.`
    : `It's ${capitalized(DAY_INFO[session.data?.day ?? 'mon'].full)} — ${count} ${word} on deck.`;
  const heroTitle = readOnly ? (showsDoneStatus ? 'PAST WORKOUT' : 'UPCOMING WORKOUT') : "TODAY'S WORKOUT";

  /** Runs one change to an exercise's state and merges the result into the list. */
  const change = async (exercise: TodayWorkoutExercise, request: () => Promise<TodayWorkoutExercise>): Promise<boolean> => {
    if (readOnly || toggling.has(exercise.exerciseId)) return false;
    setToggling((s) => new Set(s).add(exercise.exerciseId));
    try {
      const updated = await request();
      queryClient.setQueryData<TodayWorkoutSession>(key, (s) => (s ? { ...s, exercises: s.exercises.map((e) => (e.exerciseId === exercise.exerciseId ? { ...e, ...updated } : e)) } : s));
      void queryClient.invalidateQueries({ queryKey: ['week-summary'] });
      return true;
    } catch {
      // Unchanged on failure, like the iPhone.
      return false;
    } finally {
      setToggling((s) => {
        const next = new Set(s);
        next.delete(exercise.exerciseId);
        return next;
      });
    }
  };

  const toggleDone = (exercise: TodayWorkoutExercise) => change(exercise, () => workoutApi.setDone(exercise.exerciseId, !exercise.isDone));
  const skip = (exercise: TodayWorkoutExercise, reason: string) => change(exercise, () => workoutApi.skip(exercise.exerciseId, reason));
  const unskip = (exercise: TodayWorkoutExercise) => change(exercise, () => workoutApi.unskip(exercise.exerciseId));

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
    <main className="screen" style={{ paddingBottom: canComplete || (!readOnly && count > 0) ? '140px' : undefined }}>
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
                onSkip={() => setSkipping(exercise)}
                onSkippedMenu={() => setSkippedMenu(exercise)}
                onSelect={() => openDetail(exercise)}
              />
            ))}
          </div>
        )}
      </div>

      {skipping ? (
        <SkipReasonSheet
          exercise={skipping}
          onClose={() => setSkipping(null)}
          onSave={async (reason) => {
            if (await skip(skipping, reason)) setSkipping(null);
            else throw new Error('skip failed');
          }}
        />
      ) : null}
      {skippedMenu ? (
        <Sheet title={skippedMenu.name} onClose={() => setSkippedMenu(null)}>
          <div className="stack gap-md">
            {skippedMenu.skipReason ? <p className="body-md muted" style={{ margin: 0, fontStyle: 'italic' }}>{skippedMenu.skipReason}</p> : null}
            <button
              className="btn btn-secondary btn-block"
              onClick={() => {
                const exercise = skippedMenu;
                setSkippedMenu(null);
                setSkipping(exercise);
              }}
            >
              Edit reason
            </button>
            <button
              className="btn btn-secondary btn-block"
              onClick={() => {
                const exercise = skippedMenu;
                setSkippedMenu(null);
                void unskip(exercise);
              }}
            >
              Undo skip
            </button>
          </div>
        </Sheet>
      ) : null}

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

const MAX_REASON = 200;

/** Story 20-01 — the required reason for skipping an exercise (1–200 characters). */
function SkipReasonSheet({ exercise, onClose, onSave }: { exercise: TodayWorkoutExercise; onClose: () => void; onSave: (reason: string) => Promise<void> }) {
  const [reason, setReason] = useState(exercise.skipReason ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const trimmed = reason.trim();
  const valid = trimmed.length > 0 && trimmed.length <= MAX_REASON;

  const save = async () => {
    if (!valid || saving) return;
    setSaving(true);
    setError(null);
    try {
      await onSave(trimmed);
    } catch {
      setError("Couldn't skip it. Try again.");
      setSaving(false);
    }
  };

  return (
    <Sheet
      title={`Skip ${exercise.name}`}
      onClose={onClose}
      right={
        <button className="text-btn strong" disabled={!valid || saving} onClick={() => void save()}>
          {saving ? <Spinner small /> : 'Skip exercise'}
        </button>
      }
    >
      <div className="stack gap-sm">
        <label className="section-label" htmlFor="skip-reason">WHY ARE YOU SKIPPING IT?</label>
        <textarea
          id="skip-reason"
          className="field"
          aria-label="Reason"
          rows={4}
          maxLength={MAX_REASON}
          placeholder="e.g. knee sore, ran out of time"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          autoFocus
          style={{ resize: 'none' }}
        />
        <span className="label-caps muted" style={{ alignSelf: 'flex-end' }}>{trimmed.length}/{MAX_REASON}</span>
        {error ? <span className="body-md error-text">{error}</span> : null}
      </div>
    </Sheet>
  );
}
