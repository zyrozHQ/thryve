import { WeightLogDocument } from '../schemas/weight-log.schema';

export class WeightLogResponseDto {
  date!: string;
  weightKg!: number;
  /** Story 19-03 — absent when not logged. */
  waistCm?: number;

  static from(doc: WeightLogDocument): WeightLogResponseDto {
    const dto = new WeightLogResponseDto();
    dto.date = doc.date;
    dto.weightKg = doc.weightKg;
    if (doc.waistCm != null) dto.waistCm = doc.waistCm;
    return dto;
  }
}
