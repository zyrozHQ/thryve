import { ExerciseSource } from '@shared-types';
import { ExerciseDocument } from '../../exercises/schemas/exercise.schema';
import { ExerciseResponseDto } from '../../exercises/dto/exercise-response.dto';

/** Story 13-02 — the app's exercise shape plus what only the admin sees. */
export class AdminExerciseResponseDto extends ExerciseResponseDto {
  source!: ExerciseSource;
  editedFields!: string[];
  hidden!: boolean;
  // Story 16-04 — on a single exercise only (`detail()`).
  lyftaId?: string;
  legacyImageUrl?: string;
  legacyVideoUrl?: string;
  hiddenReason?: string;

  static fromDocument(doc: ExerciseDocument): AdminExerciseResponseDto {
    return AdminExerciseResponseDto.build(doc, ExerciseResponseDto.from(doc));
  }

  /** Story 16-04 — a single exercise: the row plus Lyfta's text and ids. */
  static detail(doc: ExerciseDocument): AdminExerciseResponseDto {
    const dto = AdminExerciseResponseDto.build(doc, ExerciseResponseDto.detail(doc));
    if (doc.lyftaId) dto.lyftaId = doc.lyftaId;
    if (doc.legacyImageUrl) dto.legacyImageUrl = doc.legacyImageUrl;
    if (doc.legacyVideoUrl) dto.legacyVideoUrl = doc.legacyVideoUrl;
    if (doc.hiddenReason) dto.hiddenReason = doc.hiddenReason;
    return dto;
  }

  private static build(doc: ExerciseDocument, base: ExerciseResponseDto): AdminExerciseResponseDto {
    const dto = Object.assign(new AdminExerciseResponseDto(), base);
    dto.source = doc.source;
    dto.editedFields = doc.editedFields;
    dto.hidden = doc.deletedAt !== null;
    return dto;
  }
}
