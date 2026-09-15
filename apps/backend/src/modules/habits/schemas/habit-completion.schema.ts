import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

/** `Missed` is Story 04-03's job (the end-of-day sweep) — not written by
 * anything in this story. */
export enum CompletionStatus {
  Done = 'done',
}

/**
 * One row per habit + calendar day it was actually completed — per
 * `docs/spec/spec.md#07`, Flow C.1: written **only on actual completion**,
 * never merely for being due/pending (Story 04-02, Criterion 3). Un-
 * checking (Criterion 2) deletes the row entirely rather than flipping a
 * flag, so "no entry of any kind" is a real, checkable state, not just a
 * status value.
 */
@Schema({ collection: 'habit_completions', timestamps: true })
export class HabitCompletion {
  @Prop({ type: Types.ObjectId, required: true })
  habitId!: Types.ObjectId;

  // "YYYY-MM-DD" — matches `GET /habits/due?date=`'s format, not a `Date`;
  // avoids that same endpoint's documented UTC-midnight parsing pitfall.
  @Prop({ required: true })
  date!: string;

  @Prop({ required: true, enum: CompletionStatus, default: CompletionStatus.Done })
  status!: CompletionStatus;
}

export type HabitCompletionDocument = HydratedDocument<HabitCompletion>;
export const HabitCompletionSchema = SchemaFactory.createForClass(HabitCompletion);
// One entry per habit per day — `markDone`'s upsert relies on this to stay
// idempotent-safe rather than accumulating duplicate rows on a re-mark.
HabitCompletionSchema.index({ habitId: 1, date: 1 }, { unique: true });
