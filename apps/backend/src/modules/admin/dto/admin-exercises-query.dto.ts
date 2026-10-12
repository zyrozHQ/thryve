import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { BODY_PART_CATEGORIES, MISSING_MEDIA_OPTIONS, MissingMedia } from '@shared-types';

/** Story 13-02 — filters shared by the admin's list and its counts. */
export class AdminExerciseFiltersQueryDto {
  @IsOptional()
  @IsIn(BODY_PART_CATEGORIES)
  bodyPart?: string;

  @IsOptional()
  @IsString()
  search?: string;

  // Query strings are text — only the literal `true` turns it on.
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  includeHidden = false;
}

export class ListAdminExercisesQueryDto extends AdminExerciseFiltersQueryDto {
  @IsOptional()
  @IsIn(MISSING_MEDIA_OPTIONS)
  missing?: MissingMedia;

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
