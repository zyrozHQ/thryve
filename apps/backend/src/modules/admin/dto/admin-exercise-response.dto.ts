import { ExerciseSource } from '@shared-types';
import { ExerciseDocument } from '../../exercises/schemas/exercise.schema';
import { ExerciseResponseDto } from '../../exercises/dto/exercise-response.dto';

/** Story 13-02 — the app's exercise shape plus what only the admin sees. */
export class AdminExerciseResponseDto extends ExerciseResponseDto {
  source!: ExerciseSource;
  editedFields!: string[];
  hidden!: boolean;

  static fromDocument(doc: ExerciseDocument): AdminExerciseResponseDto {
    const dto = Object.assign(new AdminExerciseResponseDto(), ExerciseResponseDto.from(doc));
    dto.source = doc.source;
    dto.editedFields = doc.editedFields;
    dto.hidden = doc.deletedAt !== null;
    return dto;
  }
}
