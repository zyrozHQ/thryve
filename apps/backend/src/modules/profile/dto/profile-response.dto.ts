import { ProfileDocument } from '../schemas/profile.schema';

export class ProfileResponseDto {
  // `!`: assigned in the static `from()` factory below, not a constructor.
  id!: string;
  currentWeightKg!: number;
  goalWeightKg!: number;
  heightCm!: number;
  bodyFatPercent!: number;
  // Story 09-01 — genuinely `null` until the user sets either from
  // Settings; no onboarding step ever captures a name, and no avatar
  // exists until one is uploaded. Never fabricated defaults.
  name!: string | null;
  /** A short-lived signed URL (the bucket is private), minted by the
   * service on each read — `null` when no avatar was ever uploaded. */
  avatarUrl!: string | null;

  static from(doc: ProfileDocument, avatarUrl: string | null): ProfileResponseDto {
    const dto = new ProfileResponseDto();
    dto.id = doc._id.toString();
    dto.currentWeightKg = doc.currentWeightKg;
    dto.goalWeightKg = doc.goalWeightKg;
    dto.heightCm = doc.heightCm;
    dto.bodyFatPercent = doc.bodyFatPercent;
    dto.name = doc.name;
    dto.avatarUrl = avatarUrl;
    return dto;
  }
}
