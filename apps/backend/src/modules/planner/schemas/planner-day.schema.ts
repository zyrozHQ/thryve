import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { DayOfWeek } from '../../habits/schemas/habit.schema';

/**
 * One ordered exercise entry in a day's plan. Array order IS display order
 * — the "Ex 01"/"Ex 02" index badge (`docs/spec/idea.md`) is just each
 * entry's 1-based position, computed by the client, not stored here.
 *
 * Has a real `_id` (the default for an array subdocument — no `{ _id:
 * false }` override) since Stories 05-03/05-04 address one specific entry
 * via `:entryId` (`PATCH`/`DELETE /planner/:day/exercises/:entryId`), not
 * by `exerciseId` — `_id` isn't `@Prop()`-decorated because Mongoose
 * populates it automatically, the same convention `Habit.createdAt`/
 * `updatedAt` already uses for timestamp fields.
 */
@Schema()
export class PlannerEntry {
  _id!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, required: true })
  exerciseId!: Types.ObjectId;

  @Prop({ required: true })
  sets!: number;

  @Prop({ required: true })
  reps!: number;

  // Placeholder ("—" in the UI) until edited — the add-exercise flow
  // (Story 05-02, `docs/spec/idea.md`) inserts a new entry with no weight
  // yet, so `null` is a real, expected state here, not an error case.
  @Prop({ type: Number, default: null })
  weight!: number | null;

  @Prop({ required: true })
  addedAt!: Date;
}
export const PlannerEntrySchema = SchemaFactory.createForClass(PlannerEntry);

/**
 * One document per weekday (Story 05-01's Backend Task) — never more than
 * 7 documents in this collection, one per `DayOfWeek` value. A day with no
 * plan yet simply has no document at all (Criterion 3's empty state is a
 * `null` from `PlannerRepository.findByDay`, not a stored empty array) —
 * documents are created lazily on first write (Story 05-02), not seeded
 * up front.
 */
@Schema({ collection: 'planner', timestamps: true })
export class PlannerDay {
  // `type: String` is required here (unlike same-file enum usages in
  // habit.schema.ts) — `DayOfWeek` is imported cross-file from that module,
  // and `@nestjs/mongoose`'s automatic type inference via reflect-metadata
  // fails to resolve an imported enum's design:type under this repo's
  // webpack build pipeline (Jest's own ts-jest compiler resolves it fine,
  // which is why this went undetected by the full e2e suite and only
  // surfaced as a real `nx serve backend` crash: "Cannot determine a type
  // for the 'PlannerDay.day' field").
  @Prop({ type: String, required: true, enum: DayOfWeek, unique: true })
  day!: DayOfWeek;

  @Prop({ type: [PlannerEntrySchema], default: [] })
  entries!: PlannerEntry[];
}

export type PlannerDayDocument = HydratedDocument<PlannerDay>;
export const PlannerDaySchema = SchemaFactory.createForClass(PlannerDay);
