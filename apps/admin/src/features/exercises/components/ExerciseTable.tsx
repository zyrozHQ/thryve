import { Link } from 'react-router';
import type { AdminExercise } from '../types';

function Badge({ children, tone }: { children: string; tone: 'neutral' | 'good' | 'warn' | 'info' }) {
  const tones = {
    neutral: 'bg-zinc-100 text-zinc-700',
    good: 'bg-emerald-100 text-emerald-800',
    warn: 'bg-amber-100 text-amber-800',
    info: 'bg-sky-100 text-sky-800',
  };
  return <span className={`inline-block rounded px-1.5 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}

interface Props {
  exercises: AdminExercise[];
  onUnhide: (exercise: AdminExercise) => void;
}

export function ExerciseTable({ exercises, onUnhide }: Props) {
  return (
    <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-zinc-200">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-zinc-200 text-xs uppercase text-zinc-500">
          <tr>
            <th className="px-3 py-2">Image</th>
            <th className="px-3 py-2">Name</th>
            <th className="px-3 py-2">Body parts</th>
            <th className="px-3 py-2">Equipment</th>
            <th className="px-3 py-2">Video</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100">
          {exercises.map((exercise) => (
            <tr key={exercise.id} className={exercise.hidden ? 'opacity-60' : undefined}>
              <td className="px-3 py-2">
                {exercise.imageUrl ? (
                  <img src={exercise.imageUrl} alt={exercise.name} loading="lazy" className="h-12 w-12 rounded object-cover" />
                ) : (
                  <Badge tone="warn">No image</Badge>
                )}
              </td>
              <td className="px-3 py-2">
                <Link to={`/exercises/${exercise.id}`} className="font-medium hover:underline">
                  {exercise.name}
                </Link>{' '}
                {exercise.source === 'custom' && <Badge tone="info">Custom</Badge>}{' '}
                {exercise.hidden && <Badge tone="neutral">Hidden</Badge>}{' '}
                {exercise.hidden && (
                  <button type="button" onClick={() => onUnhide(exercise)} className="text-xs text-sky-700 underline">
                    Unhide
                  </button>
                )}
              </td>
              <td className="px-3 py-2">{exercise.bodyParts.join(', ')}</td>
              <td className="px-3 py-2">{exercise.equipments.join(', ')}</td>
              <td className="px-3 py-2">
                {exercise.videoUrl ? <Badge tone="good">Video</Badge> : <Badge tone="warn">No video</Badge>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
