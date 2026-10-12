import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { BODY_PART_CATEGORIES } from '@shared-types';

// Shared with the admin web app (Story 13-02).
export { BODY_PART_CATEGORIES };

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
