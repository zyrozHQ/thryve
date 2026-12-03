import { Transform } from 'class-transformer';
import { IsString, MaxLength, MinLength } from 'class-validator';

/** Story 20-01 — the required reason, trimmed, 1–200 characters. */
export class SkipWorkoutSessionExerciseDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  reason!: string;
}
