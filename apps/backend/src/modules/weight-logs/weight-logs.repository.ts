import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { WeightLog, WeightLogDocument } from './schemas/weight-log.schema';

@Injectable()
export class WeightLogsRepository {
  constructor(@InjectModel(WeightLog.name) private model: Model<WeightLogDocument>) {}

  /** Newest first; with `from`, only entries on or after that date
   * ("YYYY-MM-DD" strings compare correctly as text). */
  async findAll(from?: string): Promise<WeightLogDocument[]> {
    const filter = from ? { date: { $gte: from } } : {};
    return this.model.find(filter).sort({ date: -1 }).exec();
  }

  /** Creates `date`'s entry, or overwrites its weight if it already exists
   * — the unique `date` index means a day never gets a second entry. */
  async upsertForDate(date: string, weightKg: number, waistCm?: number): Promise<WeightLogDocument> {
    const set: Record<string, number> = { weightKg };
    if (waistCm !== undefined) set.waistCm = waistCm;
    return this.model
      .findOneAndUpdate({ date }, { $set: set, $setOnInsert: { date } }, { upsert: true, returnDocument: 'after' })
      .exec();
  }
}
