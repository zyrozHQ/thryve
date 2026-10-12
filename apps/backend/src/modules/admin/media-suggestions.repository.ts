import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { MediaField, MediaSuggestion, MediaSuggestionDocument, MediaSuggestionStatus } from './schemas/media-suggestion.schema';

@Injectable()
export class MediaSuggestionsRepository {
  constructor(@InjectModel(MediaSuggestion.name) private model: Model<MediaSuggestionDocument>) {}

  async exists(exerciseId: Types.ObjectId, field: MediaField, url: string): Promise<boolean> {
    return (await this.model.exists({ exerciseId, field, url }).exec()) !== null;
  }

  /** Stores a pending suggestion unless the same one exists (any status).
   * Returns whether it was new. */
  async addPending(exerciseId: Types.ObjectId, field: MediaField, url: string, checkedAt: Date): Promise<boolean> {
    const result = await this.model
      .updateOne(
        { exerciseId, field, url },
        { $setOnInsert: { exerciseId, field, url, status: 'pending', checkedAt, source: 'csv-import' } },
        { upsert: true },
      )
      .exec();
    return result.upsertedCount === 1;
  }

  /** Story 13-07 — oldest first, so a review works through the import in order. */
  async findPage(status: MediaSuggestionStatus, page: number, limit: number): Promise<{ items: MediaSuggestionDocument[]; total: number }> {
    const [items, total] = await Promise.all([
      this.model
        .find({ status })
        .sort({ createdAt: 1, _id: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .exec(),
      this.model.countDocuments({ status }).exec(),
    ]);
    return { items, total };
  }

  async findById(id: string): Promise<MediaSuggestionDocument | null> {
    if (!Types.ObjectId.isValid(id)) return null;
    return this.model.findById(id).exec();
  }

  /** Decides a pending suggestion; `null` if it was already decided. */
  async decide(id: string, status: Exclude<MediaSuggestionStatus, 'pending'>): Promise<MediaSuggestionDocument | null> {
    return this.model
      .findOneAndUpdate({ _id: id, status: 'pending' }, { status, decidedAt: new Date() }, { returnDocument: 'after' })
      .exec();
  }
}
