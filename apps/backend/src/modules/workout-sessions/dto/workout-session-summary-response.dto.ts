import { formatTime } from '../../habits/date.util';
import { DayOfWeek } from '../../habits/schemas/habit.schema';
import { WorkoutSessionDocument } from '../schemas/workout-session.schema';
import { workoutNameFor } from '../workout-session-name.util';

/**
 * One Ledger row (`docs/spec/idea.md`'s Workout Ledger / History screen).
 * `category` is always `'STRENGTH'` — the only workout type this app's
 * execution flow actually produces; cardio sessions are explicitly out of
 * scope (`docs/spec/spec.md#03`'s scope-decision note), so this is a
 * constant, not a stored/derived field. `date`/`time` are plain strings
 * (not a `Date`/ISO8601 string) for the same reason
 * `CompletionSummaryResponseDto` avoids `completedAt` — this app's iOS
 * `JSONDecoder` has never been configured for ISO8601 date decoding.
 */
export class WorkoutSessionSummaryResponseDto {
  id!: string;
  name!: string;
  category!: 'STRENGTH';
  date!: string;
  time!: string;
  exerciseCount!: number;

  static from(doc: WorkoutSessionDocument, day: DayOfWeek): WorkoutSessionSummaryResponseDto {
    const dto = new WorkoutSessionSummaryResponseDto();
    dto.id = doc._id.toString();
    dto.name = workoutNameFor(day);
    dto.category = 'STRENGTH';
    dto.date = doc.date;
    dto.time = formatTime(doc.completedAt!);
    dto.exerciseCount = doc.doneExerciseIds.length;
    return dto;
  }
}
