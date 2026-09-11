import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

/**
 * The 15 `body_parts` categories that actually have exercises in the seeded
 * dataset (5 more are defined in the source lookup table but have zero
 * exercises — excluded, per docs/spec/spec.md#09). "All" is a UI-only
 * concept — it means omitting `bodyPart` entirely, not a value sent here.
 */
export const BODY_PART_CATEGORIES = [
  'Chest',
  'Back',
  'Shoulders',
  'Upper Arms',
  'Forearms',
  'Biceps',
  'Triceps',
  'Thighs',
  'Quadriceps',
  'Hamstrings',
  'Calves',
  'Hips',
  'Waist',
  'Cardio',
  'Neck',
] as const;

export class ListExercisesQueryDto {
  @IsOptional()
  @IsIn(BODY_PART_CATEGORIES)
  bodyPart?: string;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 20;
}
