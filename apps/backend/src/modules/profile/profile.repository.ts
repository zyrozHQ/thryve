import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Profile, ProfileDocument } from './schemas/profile.schema';

@Injectable()
export class ProfileRepository {
  constructor(@InjectModel(Profile.name) private model: Model<ProfileDocument>) {}

  async findOne(): Promise<ProfileDocument | null> {
    return this.model.findOne({ deletedAt: null }).exec();
  }

  /**
   * Upserts against the single implicit profile document — there is no id
   * to key off yet (this app has no accounts), so this matches any existing,
   * non-deleted document and creates one if none exists.
   */
  async upsertPhysicalBaseline(data: Partial<Profile>): Promise<ProfileDocument> {
    return this.model
      .findOneAndUpdate({ deletedAt: null }, { $set: data }, { returnDocument: 'after', upsert: true })
      .exec();
  }
}
