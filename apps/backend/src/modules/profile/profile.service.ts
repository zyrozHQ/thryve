import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ObjectStorageService } from '../../core/storage/object-storage.service';
import { AvatarResponseDto } from './dto/avatar-response.dto';
import { AvatarUploadUrlResponseDto } from './dto/avatar-upload-url-response.dto';
import { ProfileResponseDto } from './dto/profile-response.dto';
import { UpdatePhysicalBaselineDto } from './dto/update-physical-baseline.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ProfileRepository } from './profile.repository';
import { ProfileDocument } from './schemas/profile.schema';

// Story 09-01's own validation call — a phone photo comfortably fits well
// under this; matches Story 06-04's selfie limit for the same reasoning.
const MAX_AVATAR_BYTES = 10 * 1024 * 1024;

@Injectable()
export class ProfileService {
  constructor(
    private readonly repository: ProfileRepository,
    private readonly storage: ObjectStorageService,
  ) {}

  async updatePhysicalBaseline(dto: UpdatePhysicalBaselineDto): Promise<ProfileResponseDto> {
    return this.toResponse(await this.repository.upsert(dto));
  }

  /** Story 09-01 — the Settings screen's own read; 404 before onboarding
   * has ever created the implicit profile document (unreachable in
   * practice, since onboarding always runs first, but a real 404 is more
   * honest than fabricating a placeholder profile). */
  async getProfile(): Promise<ProfileResponseDto> {
    const profile = await this.repository.findOne();
    if (!profile) throw new NotFoundException('Profile not found');
    return this.toResponse(profile);
  }

  /** Criteria 2/3/4 — a partial update; any subset of `name` and the
   * physical-baseline fields, reflected immediately on the next read since
   * this is the same document `getProfile` reads from. */
  async updateProfile(dto: UpdateProfileDto): Promise<ProfileResponseDto> {
    const updated = await this.repository.upsert(dto);
    return this.toResponse(updated);
  }

  /** Criterion 2, step 1 of the presigned-URL flow — same shape as Story
   * 06-04's selfie upload. */
  async createAvatarUploadUrl(contentType: string): Promise<AvatarUploadUrlResponseDto> {
    const { key, uploadUrl } = await this.storage.createUploadUrl('avatars', contentType);
    return AvatarUploadUrlResponseDto.from(uploadUrl, key);
  }

  /** Criterion 2, step 2 — confirms via `HeadObject` before attaching
   * (the client's upload claim is never trusted on its own), then deletes
   * the *previous* avatar object last, best-effort. */
  async confirmAvatar(key: string): Promise<AvatarResponseDto> {
    let confirmed: { size: number };
    try {
      confirmed = await this.storage.confirmUpload(key);
    } catch {
      throw new NotFoundException(`No uploaded object found for key ${key}`);
    }

    if (confirmed.size > MAX_AVATAR_BYTES) {
      await this.storage.delete(key);
      throw new BadRequestException(`Uploaded file exceeds the ${MAX_AVATAR_BYTES}-byte limit`);
    }

    const { previousKey } = await this.repository.setAvatar(key);
    if (previousKey) {
      await this.storage.delete(previousKey);
    }
    return AvatarResponseDto.from(await this.storage.createDownloadUrl(key));
  }

  /** The bucket is private — every read gets a fresh signed avatar URL. */
  private async toResponse(doc: ProfileDocument): Promise<ProfileResponseDto> {
    const avatarUrl = doc.avatarKey ? await this.storage.createDownloadUrl(doc.avatarKey) : null;
    return ProfileResponseDto.from(doc, avatarUrl);
  }
}
