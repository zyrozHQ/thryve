import { ExerciseDocument } from '../../exercises/schemas/exercise.schema';
import { DayOfWeek } from '../../habits/schemas/habit.schema';
import { PlannerEntry } from '../schemas/planner-day.schema';

/**
 * `imageUrl` follows `ExerciseResponseDto`'s own convention — only assigned
 * when present, never `null`/`''`. `weight`, unlike that, is always present
 * (even as `null`): it's a real placeholder state the UI renders ("—"), not
 * "genuinely absent" data.
 */
export class PlannerEntryResponseDto {
  // The entry's own id (Stories 05-03/05-04's `:entryId`) — distinct from
  // `exerciseId`, which identifies the exercise catalog item this entry
  // points at, not this specific planner row.
  id!: string;
  exerciseId!: string;
  name!: string;
  imageUrl?: string;
  sets!: number;
  reps!: number;
  weight!: number | null;

  static from(entry: PlannerEntry, exercise: ExerciseDocument): PlannerEntryResponseDto {
    const dto = new PlannerEntryResponseDto();
    dto.id = entry._id.toString();
    dto.exerciseId = exercise._id.toString();
    dto.name = exercise.name;
    if (exercise.imageUrl) dto.imageUrl = exercise.imageUrl;
    dto.sets = entry.sets;
    dto.reps = entry.reps;
    dto.weight = entry.weight;
    return dto;
  }
}

export class PlannerDayResponseDto {
  day!: DayOfWeek;
  exercises!: PlannerEntryResponseDto[];

  static from(day: DayOfWeek, exercises: PlannerEntryResponseDto[]): PlannerDayResponseDto {
    const dto = new PlannerDayResponseDto();
    dto.day = day;
    dto.exercises = exercises;
    return dto;
  }
}
