import { Injectable } from '@nestjs/common';
import { todayDateString } from '../habits/date.util';
import { ProfileRepository } from '../profile/profile.repository';
import { WeightLogResponseDto } from './dto/weight-log-response.dto';
import { WeightLogsRepository } from './weight-logs.repository';

@Injectable()
export class WeightLogsService {
  constructor(
    private readonly repository: WeightLogsRepository,
    private readonly profileRepository: ProfileRepository,
  ) {}

  async findAll(): Promise<WeightLogResponseDto[]> {
    const docs = await this.repository.findAll();
    return docs.map((doc) => WeightLogResponseDto.from(doc));
  }

  /**
   * Criteria 2/3/5 — logs (or corrects) today's weight. Always today's
   * server-local date: nothing accepts a date, so a past day can't be
   * edited and a future one can't be logged. Also sets the profile's
   * current weight, so the physical baseline never goes stale.
   */
  async logToday(weightKg: number): Promise<WeightLogResponseDto> {
    const doc = await this.repository.upsertForDate(todayDateString(), weightKg);
    await this.profileRepository.upsert({ currentWeightKg: weightKg });
    return WeightLogResponseDto.from(doc);
  }
}
