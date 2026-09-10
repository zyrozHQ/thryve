import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ProfileService } from './profile.service';
import { UpdatePhysicalBaselineDto } from './dto/update-physical-baseline.dto';
import { ProfileResponseDto } from './dto/profile-response.dto';

@Controller('profile')
export class ProfileController {
  constructor(private readonly service: ProfileService) {}

  /**
   * Upsert, not strictly a create — the single implicit profile document is
   * written to repeatedly across onboarding/editing, so this always returns
   * 200 rather than 201 (see Story 01-02's workflow log for the reasoning).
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
}
