import { IsNumber, IsPositive, Max } from 'class-validator';

/** Story 11-01 — `PUT /weight-logs/today`. Kilograms only. */
export class LogWeightDto {
  @IsNumber()
  @IsPositive()
  @Max(500)
  weightKg!: number;
}
