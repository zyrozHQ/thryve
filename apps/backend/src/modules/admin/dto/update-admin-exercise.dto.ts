import { Transform } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { BODY_PART_CATEGORIES, EQUIPMENT_OPTIONS, EXERCISE_TYPES, MUSCLE_OPTIONS } from '@shared-types';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

/**
 * Story 13-03 — every field is optional; only the ones sent are checked.
 * Lists come from the dataset's own lookup tables. An empty URL or muscle
 * list clears the field. Media URLs are checked over the network by
 * `MediaUrlValidator` afterwards (422 per field), not here.
 */
export class UpdateAdminExerciseDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name?: string;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @IsIn(BODY_PART_CATEGORIES, { each: true })
  bodyParts?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @IsIn(EQUIPMENT_OPTIONS, { each: true })
  equipments?: string[];

  @IsOptional()
  @IsIn(EXERCISE_TYPES)
  exerciseType?: string;

  @IsOptional()
  @IsArray()
  @IsIn(MUSCLE_OPTIONS, { each: true })
  targetMuscles?: string[];

  @IsOptional()
  @IsArray()
  @IsIn(MUSCLE_OPTIONS, { each: true })
  synergistMuscles?: string[];

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(2048)
  imageUrl?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(2048)
  videoUrl?: string;
}
