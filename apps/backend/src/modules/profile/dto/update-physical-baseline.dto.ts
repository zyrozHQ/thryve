import { IsNumber, IsPositive, Max, Min } from 'class-validator';

export class UpdatePhysicalBaselineDto {
  @IsNumber()
  @IsPositive()
  currentWeightKg!: number;

  @IsNumber()
  @IsPositive()
  goalWeightKg!: number;

  @IsNumber()
  @IsPositive()
  heightCm!: number;

  @IsNumber()
  @Min(0)
  @Max(100)
  bodyFatPercent!: number;
}
