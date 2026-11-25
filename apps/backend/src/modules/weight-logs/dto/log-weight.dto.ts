import { IsNumber, IsOptional, IsPositive, Max, Min } from 'class-validator';

/** Story 11-01 — `PUT /weight-logs/today`. Kilograms only. */
export class LogWeightDto {
  @IsNumber()
  @IsPositive()
  @Max(500)
  weightKg!: number;

  /** Story 19-03 — waist in cm; omitted keeps today's earlier waist. */
  @IsOptional()
  @IsNumber()
  @Min(40)
  @Max(250)
  waistCm?: number;
}
