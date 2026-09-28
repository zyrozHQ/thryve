import { IsNumber, IsOptional, IsPositive, IsString, Max, Min } from 'class-validator';

/**
 * Story 09-01's `PATCH /profile` — every field optional (a partial update,
 * unlike the original `POST /profile/physical-baseline`'s all-required
 * `UpdatePhysicalBaselineDto`, which onboarding still uses as-is). Both
 * DTOs validate the same physical-baseline fields the same way; this one
 * additionally allows `name`.
 */
export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  currentWeightKg?: number;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  goalWeightKg?: number;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  heightCm?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  bodyFatPercent?: number;
}
