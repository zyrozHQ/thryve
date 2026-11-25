import { Injectable } from '@nestjs/common';
import { parseDateString, todayDateString } from '../habits/date.util';
import { ProfileRepository } from '../profile/profile.repository';
import { WeightLogResponseDto } from './dto/weight-log-response.dto';
import { WeightLogsRepository } from './weight-logs.repository';

@Injectable()
export class WeightLogsService {
  constructor(
    private readonly repository: WeightLogsRepository,
    private readonly profileRepository: ProfileRepository,
  ) {}

  /** Story 11-02 — `from` (validated format) narrows to the Dashboard
   * trend's range; `parseDateString` rejects impossible dates with a 400. */
  async findAll(from?: string): Promise<WeightLogResponseDto[]> {
    if (from) parseDateString(from);
    const docs = await this.repository.findAll(from);
    return docs.map((doc) => WeightLogResponseDto.from(doc));
  }

  /**
   * Criteria 2/3/5 — logs (or corrects) today's weight. Always today's
   * server-local date: nothing accepts a date, so a past day can't be
   * edited and a future one can't be logged. Also sets the profile's
   * current weight, so the physical baseline never goes stale.
   */
  async logToday(weightKg: number, waistCm?: number): Promise<WeightLogResponseDto> {
    const doc = await this.repository.upsertForDate(todayDateString(), weightKg, waistCm);
    await this.profileRepository.upsert({ currentWeightKg: weightKg });
    return WeightLogResponseDto.from(doc);
  }
}
