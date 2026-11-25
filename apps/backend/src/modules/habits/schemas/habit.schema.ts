import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

/** The 6 icon options confirmed in `docs/spec/spec.md#08--habits-tab-gap-closing`. */
export enum HabitIcon {
  WaterDrop = 'waterDrop',
  Flame = 'flame',
  Dumbbell = 'dumbbell',
  Meditation = 'meditation',
  Book = 'book',
  Pill = 'pill',
}

/** Story 19-01 — how habits are grouped on the iPhone (meals are not
 * habits: they live in the Diet tab, Epic 18). */
export enum HabitGroup {
  Daily = 'daily',
  Supplements = 'supplements',
  Health = 'health',
  Other = 'other',
}

/** Monthly was dropped from scope — `docs/spec/spec.md#07`. */
export enum HabitRepeat {
  Daily = 'daily',
  SpecificDays = 'specificDays',
  /** Story 17-03 — due on one date only (`date`), no streak. */
  Once = 'once',
}

export enum DayOfWeek {
  Mon = 'mon',
  Tue = 'tue',
  Wed = 'wed',
  Thu = 'thu',
  Fri = 'fri',
  Sat = 'sat',
  Sun = 'sun',
}

/** "Remind Me Before" dropdown options — `docs/spec/idea.md`'s Edit Existing field list. */
export const REMIND_BEFORE_MINUTES_OPTIONS = [5, 10, 15, 30, 60] as const;

/**
 * A habit configuration — one document per habit, one Habits-tab row and
 * one Edit Existing form regardless of how many days it's scheduled for
 * (`docs/spec/spec.md#07`, Flow A.5). Daily-tracking completion/missed
 * entries live in a separate collection (Epic 04), not here.
 *
 * Deliberately has NO `deletedAt`/soft-delete field — unlike this repo's
 * usual convention (`AGENTS.md`'s canonical Repository pattern), habits are
 * hard-deleted (Story 03-03, `docs/spec/spec.md#08`'s DELETE HABIT flow):
 * deletion is an explicit, confirmed, irreversible action that also
 * cascade-deletes the habit's tracking history, so there's nothing a soft
 * delete would meaningfully preserve.
 */
/** Story 19-06 — a habit ticked on the phone from Apple Health. */
@Schema({ _id: false })
export class HealthLink {
  @Prop({ required: true, enum: ['steps'] })
  metric!: 'steps';

  @Prop({ required: true })
  target!: number;
}
const HealthLinkSchema = SchemaFactory.createForClass(HealthLink);

@Schema({ collection: 'habits', timestamps: true })
export class Habit {
  @Prop({ required: true, trim: true })
  name!: string;

  @Prop({ required: true, enum: HabitIcon })
  icon!: HabitIcon;

  @Prop({ required: true, enum: HabitRepeat })
  repeat!: HabitRepeat;

  // `default: undefined` — see Story 02-01's Mongoose gotcha: array-type
  // schema paths default to `[]` unless told otherwise, which would break
  // "genuinely absent" for a Daily habit (no selectedDays at all, per
  // spec step 07 Flow A.2 — "no further input").
  @Prop({ type: [String], enum: DayOfWeek, default: undefined })
  selectedDays?: DayOfWeek[];

  // Free-form "HH:mm" (24-hour) rather than a Date — applies regardless of
  // Repeat type and has no associated calendar date of its own.
  /** Story 17-03 — "YYYY-MM-DD", only for `repeat: once`. */
  @Prop({ type: String, default: undefined })
  date?: string;

  @Prop({ required: true })
  timeOfDay!: string;

  @Prop({ default: false })
  remindersEnabled!: boolean;

  @Prop({ default: 10 })
  remindBeforeMinutes!: number;

  /** Story 19-01 — a short target or note ("3.5 L", "with lunch"). */
  @Prop({ type: String, default: null })
  note!: string | null;

  @Prop({ type: String, enum: HabitGroup, default: HabitGroup.Daily })
  group!: HabitGroup;

  @Prop({ type: HealthLinkSchema, default: null })
  healthLink!: HealthLink | null;

  // Not `@Prop()`-decorated — `timestamps: true` above already makes
  // Mongoose populate these at runtime; declaring them as plain class
  // fields just gives TypeScript the type (`HabitStreakService` reads
  // `createdAt` as a streak's backward-walk boundary — a habit has no
  // history before it existed).
  createdAt!: Date;
  updatedAt!: Date;
}

export type HabitDocument = HydratedDocument<Habit>;
export const HabitSchema = SchemaFactory.createForClass(Habit);
