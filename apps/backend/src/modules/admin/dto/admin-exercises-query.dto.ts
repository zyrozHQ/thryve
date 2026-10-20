import { Transform, Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsBoolean, IsIn, IsInt, IsMongoId, IsOptional, IsString, Max, Min } from 'class-validator';
import { BODY_PART_CATEGORIES, EQUIPMENT_OPTIONS, MISSING_MEDIA_OPTIONS, MissingMedia } from '@shared-types';

/** Story 13-02 — filters shared by the admin's list and its counts. */
export class AdminExerciseFiltersQueryDto {
  @IsOptional()
  @IsIn(BODY_PART_CATEGORIES)
  bodyPart?: string;

  // Story 13-08.
  @IsOptional()
  @IsIn(EQUIPMENT_OPTIONS)
  equipment?: string;

  @IsOptional()
  @IsString()
  search?: string;

  // Query strings are text — only the literal `true` turns it on.
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  includeHidden = false;
}

/** Story 13-08 — everything that decides which exercises the list shows,
 * minus paging: the body of `hide-matching` / `unhide-matching`. */
export class AdminExerciseMatchDto extends AdminExerciseFiltersQueryDto {
  @IsOptional()
  @IsIn(MISSING_MEDIA_OPTIONS)
  missing?: MissingMedia;
}

export class ListAdminExercisesQueryDto extends AdminExerciseMatchDto {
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

/** Story 13-08 — bulk hide/unhide; one page of the browser at most. */
export class ExerciseIdsBatchDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @IsMongoId({ each: true })
  ids!: string[];
}
