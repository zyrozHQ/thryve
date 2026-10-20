import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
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

/** Story 16-04 — each line trimmed, blank lines dropped. */
const trimLines = ({ value }: { value: unknown }) =>
  Array.isArray(value)
    ? value.map((line) => (typeof line === 'string' ? line.trim() : line)).filter((line) => line !== '')
    : value;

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

  // Story 16-04 — Lyfta's text; an empty list or string clears it.
  @IsOptional()
  @Transform(trimLines)
  @IsArray()
  @ArrayMaxSize(50)
  @IsString({ each: true })
  @MaxLength(2000, { each: true })
  instructions?: string[];

  @IsOptional()
  @Transform(trimLines)
  @IsArray()
  @ArrayMaxSize(50)
  @IsString({ each: true })
  @MaxLength(2000, { each: true })
  tips?: string[];

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(5000)
  overview?: string;
}
