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
   * non-deleted document and creates one if none exists. Shared by the
   * original onboarding `POST /profile/physical-baseline` (Story 01-02,
   * always sends all four baseline fields) and Story 09-01's `PATCH
   * /profile` (any partial subset of fields, including `name`) — both are
   * the same "$set whatever was given" operation underneath.
   */
  async upsert(data: Partial<Profile>): Promise<ProfileDocument> {
    return this.model
      .findOneAndUpdate({ deletedAt: null }, { $set: data }, { returnDocument: 'after', upsert: true })
      .exec();
  }

  /**
   * Story 09-01 — mirrors `WorkoutSessionsRepository.setSelfie`'s exact
   * pattern: atomic upsert + `returnDocument: 'before'` hands back the
   * pre-update document in the same call, so the caller learns the
   * *previous* `avatarKey` to delete from storage without a racing
   * separate read.
   */
  async setAvatar(key: string, url: string): Promise<{ previousKey: string | null }> {
    const before = await this.model
      .findOneAndUpdate({ deletedAt: null }, { $set: { avatarKey: key, avatarUrl: url } }, { upsert: true, returnDocument: 'before' })
      .exec();
    return { previousKey: before?.avatarKey ?? null };
  }
}
