import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsEnum, IsNumber, IsOptional, Matches, Max, Min, ValidateNested } from 'class-validator';
import { DayOfWeek } from '../../habits/schemas/habit.schema';

export class CheckpointDto {
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be YYYY-MM-DD' })
  date!: string;

  @IsNumber()
  @Min(20)
  @Max(400)
  targetKg!: number;
}

/** Story 19-03 — `PUT /admin/goal`. Without `checkpoints`, they are filled in a straight line. */
export class SetGoalDto {
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'startDate must be YYYY-MM-DD' })
  startDate!: string;

  @IsNumber()
  @Min(20)
  @Max(400)
  startWeightKg!: number;

  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'targetDate must be YYYY-MM-DD' })
  targetDate!: string;

  @IsNumber()
  @Min(20)
  @Max(400)
  targetWeightKg!: number;

  @IsOptional()
  @IsEnum(DayOfWeek)
  weighInDay?: DayOfWeek;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(80)
  @ValidateNested({ each: true })
  @Type(() => CheckpointDto)
  checkpoints?: CheckpointDto[];
}

export interface GoalView {
  startDate: string;
  startWeightKg: number;
  targetDate: string;
  targetWeightKg: number;
  weighInDay: DayOfWeek;
  checkpoints: { date: string; targetKg: number }[];
  progress: {
    latestWeighIn: { date: string; weightKg: number } | null;
    checkpoint: { date: string; targetKg: number } | null;
    onTrack: boolean | null;
    behindKg: number | null;
    daysLeft: number;
  };
}
