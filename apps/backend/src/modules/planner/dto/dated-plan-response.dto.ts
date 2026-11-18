import { DayOfWeek } from '../../habits/schemas/habit.schema';
import { PlannerEntryResponseDto } from './planner-day-response.dto';

/**
 * Story 17-01 — the plan that applies to one calendar date: its one-time
 * plan (`isOneTime: true`) or, without one, its weekday's weekly plan.
 * Entries have the same shape as `GET /planner/:day`.
 */
export class DatedPlanResponseDto {
  date!: string;
  day!: DayOfWeek;
  isOneTime!: boolean;
  exercises!: PlannerEntryResponseDto[];

  static from(date: string, day: DayOfWeek, isOneTime: boolean, exercises: PlannerEntryResponseDto[]): DatedPlanResponseDto {
    const dto = new DatedPlanResponseDto();
    dto.date = date;
    dto.day = day;
    dto.isOneTime = isOneTime;
    dto.exercises = exercises;
    return dto;
  }
}
