import { Link, useParams } from 'react-router';
import { useAdminExercise, useSetExerciseHidden } from './api';
import { ExerciseForm } from './components/ExerciseForm';
import type { AdminExercise } from './types';

/** Story 13-04 — Hide asks first: it removes the exercise from the app's
 * Library, search, Related Exercises and the Planner add flow. */
function HiddenToggle({ exercise }: { exercise: AdminExercise }) {
  const setHidden = useSetExerciseHidden();
  function toggle() {
    const hiding = !exercise.hidden;
    if (
      hiding &&
      !window.confirm(`Hide "${exercise.name}"? It disappears from the app's Library, search and the Planner's add list. Plans that already include it keep it.`)
    ) {
      return;
    }
    setHidden.mutate({ id: exercise.id, hidden: hiding });
  }
  return (
    <button
      type="button"
      onClick={toggle}
      disabled={setHidden.isPending}
      className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm disabled:opacity-50"
    >
      {exercise.hidden ? 'Unhide' : 'Hide'}
    </button>
  );
}

export function ExerciseEditPage() {
  const { id = '' } = useParams();
  const exercise = useAdminExercise(id);

  return (
    <main className="mx-auto max-w-4xl space-y-4 px-4 py-6">
      <Link to="/" className="text-sm text-zinc-600 hover:underline">
        ← All exercises
      </Link>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Edit exercise</h1>
        {exercise.data && <HiddenToggle exercise={exercise.data} />}
      </div>
      {exercise.isPending && <p className="text-zinc-500">Loading…</p>}
      {exercise.isError && (
        <p role="alert" className="text-red-600">
          Couldn't load this exercise.
        </p>
      )}
      {/* Keyed by id so the form's draft resets when the exercise changes. */}
      {exercise.data && <ExerciseForm key={exercise.data.id} exercise={exercise.data} />}
    </main>
  );
}
