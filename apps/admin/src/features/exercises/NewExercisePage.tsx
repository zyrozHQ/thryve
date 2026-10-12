import { Link, useNavigate } from 'react-router';
import { ExerciseForm } from './components/ExerciseForm';

/** Story 13-04 — a custom exercise, from the same form as edit. */
export function NewExercisePage() {
  const navigate = useNavigate();
  return (
    <main className="mx-auto max-w-4xl space-y-4 px-4 py-6">
      <Link to="/" className="text-sm text-zinc-600 hover:underline">
        ← All exercises
      </Link>
      <h1 className="text-2xl font-semibold">New exercise</h1>
      <ExerciseForm onCreated={(created) => navigate(`/exercises/${created.id}`, { replace: true })} />
    </main>
  );
}
