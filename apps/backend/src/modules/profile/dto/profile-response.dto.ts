import { ProfileDocument } from '../schemas/profile.schema';

export class ProfileResponseDto {
  // `!`: assigned in the static `from()` factory below, not a constructor.
  id!: string;
  currentWeightKg!: number;
  goalWeightKg!: number;
  heightCm!: number;
  bodyFatPercent!: number;

  static from(doc: ProfileDocument): ProfileResponseDto {
    const dto = new ProfileResponseDto();
    dto.id = doc._id.toString();
    dto.currentWeightKg = doc.currentWeightKg;
    dto.goalWeightKg = doc.goalWeightKg;
    dto.heightCm = doc.heightCm;
    dto.bodyFatPercent = doc.bodyFatPercent;
    return dto;
  }
}
