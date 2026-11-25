import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

/** Story 19-02 — `GET /habits/:id/history?days=7`. */
export class HabitHistoryQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(91)
  days = 7;
}

export type HabitDayStatus = 'done' | 'missed' | 'pending' | 'not_due';

export interface HabitHistoryDay {
  date: string;
  status: HabitDayStatus;
}
