import { formatTime } from '../../habits/date.util';
import { DayOfWeek } from '../../habits/schemas/habit.schema';
import { WorkoutSessionDocument } from '../schemas/workout-session.schema';
import { workoutNameFor } from '../workout-session-name.util';

/**
 * Story 07-02 — the Ledger row's summary plus the one field it deliberately
 * omits: `selfieUrl`. Kept as its own DTO rather than reusing
 * `WorkoutSessionSummaryResponseDto` (even though every other field is
 * identical) since the Ledger list and Session Detail are different
 * contracts — the list never needs the selfie, and adding it there "for
 * free" would expose more than that endpoint's own spec calls for.
 */
export class WorkoutSessionDetailResponseDto {
  id!: string;
  name!: string;
  category!: 'STRENGTH';
  date!: string;
  time!: string;
  exerciseCount!: number;
  selfieUrl!: string | null;

  static from(doc: WorkoutSessionDocument, day: DayOfWeek): WorkoutSessionDetailResponseDto {
    const dto = new WorkoutSessionDetailResponseDto();
    dto.id = doc._id.toString();
    dto.name = workoutNameFor(day);
    dto.category = 'STRENGTH';
    dto.date = doc.date;
    dto.time = formatTime(doc.completedAt!);
    dto.exerciseCount = doc.doneExerciseIds.length;
    dto.selfieUrl = doc.selfieUrl;
    return dto;
  }
}
