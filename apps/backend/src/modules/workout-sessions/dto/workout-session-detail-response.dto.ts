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
  /** Story 20-01 — the day's skipped exercises with their reasons. */
  skippedCount!: number;
  skipped!: { exerciseId: string; name: string; reason: string }[];
  selfieUrl!: string | null;

  /** `selfieUrl` is a short-lived signed URL minted by the service on each
   * read (the bucket is private), or `null` when no selfie was taken. */
  static from(doc: WorkoutSessionDocument, day: DayOfWeek, selfieUrl: string | null): WorkoutSessionDetailResponseDto {
    const dto = new WorkoutSessionDetailResponseDto();
    dto.id = doc._id.toString();
    dto.name = workoutNameFor(day);
    dto.category = 'STRENGTH';
    dto.date = doc.date;
    dto.time = formatTime(doc.completedAt!);
    dto.exerciseCount = doc.doneExerciseIds.length;
    dto.skipped = (doc.skipped ?? []).map(({ exerciseId, name, reason }) => ({ exerciseId, name, reason }));
    dto.skippedCount = dto.skipped.length;
    dto.selfieUrl = selfieUrl;
    return dto;
  }
}
