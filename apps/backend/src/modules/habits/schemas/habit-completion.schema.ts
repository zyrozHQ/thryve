import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export enum CompletionStatus {
  Done = 'done',
  // Written only by `HabitSweepService`'s end-of-day sweep (Story 04-03) —
  // never by the check-off/uncheck endpoints (Story 04-02), which only
  // ever write `Done` or delete the row entirely.
  Missed = 'missed',
}

/**
 * One row per habit + calendar day it was actually completed **or**
 * confirmed missed — per `docs/spec/spec.md#07`, Flow C.1/D.1: a `Done`
 * entry is written only on actual completion (Story 04-02, Criterion 3);
 * a `Missed` entry is written only by the end-of-day sweep, once that day
 * has fully passed with no completion. Un-checking a same-day completion
 * (Story 04-02, Criterion 2) deletes the row entirely rather than
 * flipping a flag — "no entry of any kind" is a real, checkable state for
 * today, not just a status value; it's only ever `Missed` for a past day.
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
