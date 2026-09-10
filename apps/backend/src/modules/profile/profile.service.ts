import { Injectable } from '@nestjs/common';
import { ProfileRepository } from './profile.repository';
import { UpdatePhysicalBaselineDto } from './dto/update-physical-baseline.dto';
import { ProfileDocument } from './schemas/profile.schema';

@Injectable()
export class ProfileService {
  constructor(private readonly repository: ProfileRepository) {}

  async updatePhysicalBaseline(dto: UpdatePhysicalBaselineDto): Promise<ProfileDocument> {
    return this.repository.upsertPhysicalBaseline(dto);
  }
}
