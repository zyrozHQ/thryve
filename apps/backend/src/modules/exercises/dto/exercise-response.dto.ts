import { ExerciseDocument } from '../schemas/exercise.schema';

/**
 * `relatedExercises` is deliberately never exposed here — AC6 requires it's
 * "not surfaced anywhere in the UI" (docs/spec/spec.md#09's Out of Scope).
 *
 * `imageUrl`/`videoUrl`/`targetMuscles`/`synergistMuscles` are only
 * assigned when present on the document — an omitted property serializes
 * as absent from the JSON response entirely (never `null`/`''`/`[]`),
 * matching Criterion 2's "genuinely absent" from the seed story.
 */
export class ExerciseResponseDto {
  id!: string;
  name!: string;
  imageUrl?: string;
  videoUrl?: string;
  equipments!: string[];
  bodyParts!: string[];
  exerciseType!: string;
  targetMuscles?: string[];
  synergistMuscles?: string[];
  sortPriority!: number;

  static from(doc: ExerciseDocument): ExerciseResponseDto {
    const dto = new ExerciseResponseDto();
    dto.id = doc._id.toString();
    dto.name = doc.name;
    dto.equipments = doc.equipments;
    dto.bodyParts = doc.bodyParts;
    dto.exerciseType = doc.exerciseType;
    dto.sortPriority = doc.sortPriority;
    if (doc.imageUrl) dto.imageUrl = doc.imageUrl;
    if (doc.videoUrl) dto.videoUrl = doc.videoUrl;
    if (doc.targetMuscles?.length) dto.targetMuscles = doc.targetMuscles;
    if (doc.synergistMuscles?.length) dto.synergistMuscles = doc.synergistMuscles;
    return dto;
  }
}
