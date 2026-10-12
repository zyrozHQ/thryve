import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsBoolean, IsIn, IsInt, IsMongoId, IsOptional, Max, Min } from 'class-validator';
import { ExerciseDocument } from '../../exercises/schemas/exercise.schema';
import { MediaField, MediaSuggestionDocument, MediaSuggestionStatus } from '../schemas/media-suggestion.schema';

export class ListMediaSuggestionsQueryDto {
  @IsOptional()
  @IsIn(['pending', 'approved', 'rejected'])
  status: MediaSuggestionStatus = 'pending';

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

export class ApproveMediaSuggestionDto {
  /** Replace a value the exercise already has (Criterion 6). */
  @IsOptional()
  @IsBoolean()
  replace?: boolean;
}

export class ApproveMediaSuggestionsBatchDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @IsMongoId({ each: true })
  ids!: string[];
}

export class MediaSuggestionResponseDto {
  id!: string;
  exerciseId!: string;
  exerciseName?: string;
  field!: MediaField;
  url!: string;
  /** What the exercise has in that field now, if anything. */
  currentUrl?: string;
  status!: MediaSuggestionStatus;
  checkedAt!: Date;

  static from(doc: MediaSuggestionDocument, exercise?: ExerciseDocument | null): MediaSuggestionResponseDto {
    const dto = new MediaSuggestionResponseDto();
    dto.id = doc._id.toString();
    dto.exerciseId = doc.exerciseId.toString();
    dto.field = doc.field;
    dto.url = doc.url;
    dto.status = doc.status;
    dto.checkedAt = doc.checkedAt;
    if (exercise) {
      dto.exerciseName = exercise.name;
      const current = doc.field === 'image' ? exercise.imageUrl : exercise.videoUrl;
      if (current) dto.currentUrl = current;
    }
    return dto;
  }
}

export interface BatchApproveResult {
  id: string;
  status: 'approved' | 'failed';
  message?: string;
}
