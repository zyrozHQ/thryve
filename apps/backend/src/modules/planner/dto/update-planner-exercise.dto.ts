import { IsInt, IsNumber, IsOptional, IsPositive } from 'class-validator';

/**
 * All three fields optional (a `PATCH`, not a full replace) — the Planner
 * card's inline editor (Story 05-03) may send just the field(s) the user
 * actually changed. `weight` allows a decimal (e.g. 62.5 kg); `sets`/`reps`
 * are always whole numbers. There's no way to clear `weight` back to the
 * placeholder `null` — only ever replacing it with a real value, matching
 * `docs/spec/spec.md#04`'s "replaces the placeholder values with the real
 * plan" framing (never described as re-clearable).
 */
export class UpdatePlannerExerciseDto {
  @IsOptional()
  @IsInt()
  @IsPositive()
  sets?: number;

  @IsOptional()
  @IsInt()
  @IsPositive()
  reps?: number;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  weight?: number;
}

export type PlannerEntryUpdate = Pick<UpdatePlannerExerciseDto, 'sets' | 'reps' | 'weight'>;
