import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

/**
 * Story 11-01 — one body-weight entry per calendar day. `date` is the
 * server-local "YYYY-MM-DD" (same convention as habits and workout
 * sessions) and unique, so a day can never hold two entries.
 */
@Schema({ timestamps: true, collection: 'weight_logs' })
export class WeightLog {
  @Prop({ required: true, unique: true })
  date!: string;

  @Prop({ required: true })
  weightKg!: number;

  /** Story 19-03 — waist at the navel, logged with the weight (optional). */
  @Prop({ type: Number, default: null })
  waistCm!: number | null;
}

export type WeightLogDocument = HydratedDocument<WeightLog>;
export const WeightLogSchema = SchemaFactory.createForClass(WeightLog);
