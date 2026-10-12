import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type MediaField = 'image' | 'video';
export type MediaSuggestionStatus = 'pending' | 'approved' | 'rejected';

/**
 * Story 13-06 — a media URL proposed for an exercise, already checked by
 * `MediaUrlValidator`, waiting for the owner's review in the admin (13-07).
 * Importing never writes to `exercises`; only an approval does.
 */
@Schema({ collection: 'media_suggestions', timestamps: true })
export class MediaSuggestion {
  @Prop({ type: Types.ObjectId, required: true })
  exerciseId!: Types.ObjectId;

  @Prop({ type: String, enum: ['image', 'video'], required: true })
  field!: MediaField;

  @Prop({ required: true })
  url!: string;

  @Prop({ type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' })
  status!: MediaSuggestionStatus;

  @Prop({ type: Date, required: true })
  checkedAt!: Date;

  @Prop({ type: String, default: 'csv-import' })
  source!: string;

  // Story 13-07 — when it was approved or rejected.
  @Prop({ type: Date, default: null })
  decidedAt!: Date | null;
}

export type MediaSuggestionDocument = HydratedDocument<MediaSuggestion>;
export const MediaSuggestionSchema = SchemaFactory.createForClass(MediaSuggestion);
// One suggestion per exercise + field + URL, so re-importing a file is a no-op.
MediaSuggestionSchema.index({ exerciseId: 1, field: 1, url: 1 }, { unique: true });
