import { WeightLogDocument } from '../schemas/weight-log.schema';

export class WeightLogResponseDto {
  date!: string;
  weightKg!: number;

  static from(doc: WeightLogDocument): WeightLogResponseDto {
    const dto = new WeightLogResponseDto();
    dto.date = doc.date;
    dto.weightKg = doc.weightKg;
    return dto;
  }
}
