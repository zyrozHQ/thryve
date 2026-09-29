import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { WeightLog, WeightLogDocument } from './schemas/weight-log.schema';

@Injectable()
export class WeightLogsRepository {
  constructor(@InjectModel(WeightLog.name) private model: Model<WeightLogDocument>) {}

  /** Newest first. */
  async findAll(): Promise<WeightLogDocument[]> {
    return this.model.find().sort({ date: -1 }).exec();
  }

  /** Creates `date`'s entry, or overwrites its weight if it already exists
   * — the unique `date` index means a day never gets a second entry. */
  async upsertForDate(date: string, weightKg: number): Promise<WeightLogDocument> {
    return this.model
      .findOneAndUpdate({ date }, { $set: { weightKg }, $setOnInsert: { date } }, { upsert: true, returnDocument: 'after' })
      .exec();
  }
}
