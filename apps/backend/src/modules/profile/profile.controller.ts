import { Body, Controller, Get, HttpCode, Patch, Post } from '@nestjs/common';
import { ProfileService } from './profile.service';
import { AvatarResponseDto } from './dto/avatar-response.dto';
import { AvatarUploadUrlResponseDto } from './dto/avatar-upload-url-response.dto';
import { ConfirmAvatarUploadDto } from './dto/confirm-avatar-upload.dto';
import { CreateAvatarUploadUrlDto } from './dto/create-avatar-upload-url.dto';
import { UpdatePhysicalBaselineDto } from './dto/update-physical-baseline.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ProfileResponseDto } from './dto/profile-response.dto';

@Controller('profile')
export class ProfileController {
  constructor(private readonly service: ProfileService) {}

  // Story 09-01 — the Settings screen's own read.
  @Get()
  async getProfile(): Promise<ProfileResponseDto> {
    return this.service.getProfile();
  }

  // Story 09-01 — partial update (name and/or any physical-baseline field).
  @Patch()
  async updateProfile(@Body() dto: UpdateProfileDto): Promise<ProfileResponseDto> {
    return this.service.updateProfile(dto);
  }

  /**
   * Upsert, not strictly a create — the single implicit profile document is
   * written to repeatedly across onboarding/editing, so this always returns
   * 200 rather than 201 (see Story 01-02's workflow log for the reasoning).
   * Kept as its own endpoint (not folded into `PATCH /profile` above) since
   * onboarding's `PhysicalBaselineView` already calls this exact contract —
   * `PATCH /profile` is Story 09-01's own addition for Settings, not a
   * replacement for it.
   *
   * Returns the plain resource, not `{ data: ... }` — the global
   * `ResponseInterceptor` (core/interceptors) already wraps every controller
   * return value in that envelope; wrapping it here too double-wraps the
   * response (see HealthController for the same pattern).
   */
  @Post('physical-baseline')
  @HttpCode(200)
  async updatePhysicalBaseline(@Body() dto: UpdatePhysicalBaselineDto): Promise<ProfileResponseDto> {
    const profile = await this.service.updatePhysicalBaseline(dto);
    return ProfileResponseDto.from(profile);
  }

  // Story 09-01 — presigned-URL avatar upload, step 1.
  @Post('avatar/upload-url')
  async createAvatarUploadUrl(@Body() dto: CreateAvatarUploadUrlDto): Promise<AvatarUploadUrlResponseDto> {
    return this.service.createAvatarUploadUrl(dto.contentType);
  }

  // Story 09-01 — presigned-URL avatar upload, step 2.
  @Post('avatar/confirm')
  @HttpCode(201)
  async confirmAvatar(@Body() dto: ConfirmAvatarUploadDto): Promise<AvatarResponseDto> {
    return this.service.confirmAvatar(dto.key);
  }
}
