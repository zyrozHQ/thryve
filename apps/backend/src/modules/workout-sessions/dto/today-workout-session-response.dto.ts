import { DayOfWeek } from '../../habits/schemas/habit.schema';
import { PlannerEntryResponseDto } from '../../planner/dto/planner-day-response.dto';

/**
 * `docs/spec/idea.md`'s Current Workout CTA card also describes a
 * per-workout "name" (e.g. "HEAVY PUSH DAY") and "category tag" (e.g.
 * "STRENGTH") — both pure Stitch-mockup flavor text with no backing data
 * anywhere in this app's model (the Planner has no name/category concept
 * for a day's plan, only an ordered exercise list). Dropped here rather
 * than fabricated, the same call already made for the Workout Ledger's
 * unsupported Duration/Total Weight Moved fields (`docs/spec/spec.md`'s
 * step-03 scope decision) — see Story 06-01's workflow log for the full
 * reasoning and the flag for product to weigh in on.
 */
export type WorkoutExerciseStatus = 'open' | 'done' | 'skipped';

export class TodayWorkoutExerciseResponseDto extends PlannerEntryResponseDto {
  isDone!: boolean;
  /** Story 20-01 — `isDone` stays for the iPhone app; `status` adds skipped. */
  status!: WorkoutExerciseStatus;
  /** Story 20-01 — the reason when `status` is `skipped`, otherwise `null`. */
  skipReason!: string | null;

  static fromEntry(entry: PlannerEntryResponseDto, isDone: boolean, skipReason: string | null = null): TodayWorkoutExerciseResponseDto {
    const dto = new TodayWorkoutExerciseResponseDto();
    Object.assign(dto, entry);
    const skipped = !isDone && skipReason !== null;
    dto.isDone = isDone;
    dto.status = isDone ? 'done' : skipped ? 'skipped' : 'open';
    dto.skipReason = skipped ? skipReason : null;
    return dto;
  }
}

export class TodayWorkoutSessionResponseDto {
  day!: DayOfWeek;
  isRestDay!: boolean;
  exercises!: TodayWorkoutExerciseResponseDto[];
  /** Story 06-04 — today's selfie as a short-lived signed URL (the bucket
   * is private), so Today's Exercise List shows it whenever it's opened;
   * `null` until one is taken. */
  selfieUrl!: string | null;
  /** Story 17-01 — `true` when this date's workout is its one-time plan,
   * `false` when it's the weekday's weekly plan. */
  isOneTime!: boolean;

  static from(
    day: DayOfWeek,
    exercises: TodayWorkoutExerciseResponseDto[],
    selfieUrl: string | null,
    isOneTime: boolean,
  ): TodayWorkoutSessionResponseDto {
    const dto = new TodayWorkoutSessionResponseDto();
    dto.day = day;
    dto.isRestDay = exercises.length === 0;
    dto.exercises = exercises;
    dto.selfieUrl = selfieUrl;
    dto.isOneTime = isOneTime;
    return dto;
  }
}
