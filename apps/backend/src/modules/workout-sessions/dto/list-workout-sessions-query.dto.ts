import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class ListWorkoutSessionsQueryDto {
  @IsOptional()
  @IsString()
  search?: string;

  /** Inclusive, "YYYY-MM-DD" — validated as a real calendar date in the
   * service (matching `HabitsService.findDue`'s date-string convention),
   * not here, since that check needs `BadRequestException`'s message
   * shape, not `class-validator`'s. */
  @IsOptional()
  @IsString()
  from?: string;

  @IsOptional()
  @IsString()
  to?: string;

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
