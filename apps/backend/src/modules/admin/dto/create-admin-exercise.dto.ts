import { OmitType } from '@nestjs/mapped-types';
import { Transform } from 'class-transformer';
import { ArrayMinSize, IsArray, IsIn, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { BODY_PART_CATEGORIES, EXERCISE_TYPES } from '@shared-types';
import { UpdateAdminExerciseDto } from './update-admin-exercise.dto';

/**
 * Story 13-04 — the 13-03 edit fields, with name, at least one body part and
 * the exercise type required. Equipment, muscles and media stay optional.
 * (`OmitType`, not plain `extends`: the parent's `@IsOptional()` would be
 * inherited and skip these required checks.)
 */
export class CreateAdminExerciseDto extends OmitType(UpdateAdminExerciseDto, ['name', 'bodyParts', 'exerciseType'] as const) {
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name!: string;

  @IsArray()
  @ArrayMinSize(1)
  @IsIn(BODY_PART_CATEGORIES, { each: true })
  bodyParts!: string[];

  @IsIn(EXERCISE_TYPES)
  exerciseType!: string;
}
