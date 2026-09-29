import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { SweepState, SweepStateDocument } from './schemas/sweep-state.schema';

@Injectable()
export class SweepStateRepository {
  constructor(@InjectModel(SweepState.name) private model: Model<SweepStateDocument>) {}

  async getLastSweptDate(key: string): Promise<string | null> {
    const doc = await this.model.findOne({ key }).exec();
    return doc?.lastSweptDate ?? null;
  }

  async setLastSweptDate(key: string, date: string): Promise<void> {
    await this.model.updateOne({ key }, { $set: { lastSweptDate: date } }, { upsert: true }).exec();
  }
}
