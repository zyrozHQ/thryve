import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { DayOfWeek, Habit, HabitDocument, HabitRepeat } from './schemas/habit.schema';

@Injectable()
export class HabitsRepository {
  constructor(@InjectModel(Habit.name) private model: Model<HabitDocument>) {}

  async create(data: Partial<Habit>): Promise<HabitDocument> {
    return this.model.create(data);
  }

  // No soft-delete filter — see the `Habit` schema's doc comment on why
  // habits are hard-deleted, unlike this repo's usual convention.
  async findAll(): Promise<HabitDocument[]> {
    return this.model.find().exec();
  }

  /** Returns `null` (never throws) for a malformed id — same convention as
   * `ExercisesRepository.findById`. */
  async findById(id: string): Promise<HabitDocument | null> {
    if (!Types.ObjectId.isValid(id)) return null;
    return this.model.findOne({ _id: id }).exec();
  }

  /**
   * `data.selectedDays === undefined` must actively `$unset` the field in
   * Mongo, not just get silently dropped — Mongoose's default `$set`-only
   * update ignores undefined-valued keys instead of removing them, which
   * would leave a stale `selectedDays` array on a habit switched from
   * Specific Days back to Daily. The service always assigns
   * `data.selectedDays` explicitly (even to `undefined`) so this check
   * reliably distinguishes "clear it" from "field not part of this update".
   */
  async update(id: string, data: Partial<Habit>): Promise<HabitDocument | null> {
    if (!Types.ObjectId.isValid(id)) return null;
    const { selectedDays, date, ...rest } = data;
    const set: Record<string, unknown> = { ...rest };
    const unset: Record<string, ''> = {};
    // An explicit `undefined` for these optional, schedule-dependent fields
    // means "remove it" (e.g. switching schedules), not "leave as is".
    if ('selectedDays' in data) {
      if (selectedDays === undefined) unset.selectedDays = '';
      else set.selectedDays = selectedDays;
    }
    if ('date' in data) {
      if (date === undefined) unset.date = '';
      else set.date = date;
    }
    const update: Record<string, unknown> = { $set: set };
    if (Object.keys(unset).length > 0) update.$unset = unset;
    return this.model.findOneAndUpdate({ _id: id }, update, { returnDocument: 'after' }).exec();
  }

  /**
   * Hard delete — see the schema's doc comment on why habits deliberately
   * skip this repo's usual soft-delete convention (Story 03-03,
   * `docs/spec/spec.md#08`'s DELETE HABIT flow: an irreversible,
   * confirmed action). Returns whether a document was actually removed,
   * so the service can tell "deleted" from "already gone" (404).
   *
   * Cascade-deleting completion entries happens in `HabitsService.remove`
   * (via `HabitCompletionsRepository`), not here — this method only ever
   * touches the `habits` collection itself.
   */
  async delete(id: string): Promise<boolean> {
    if (!Types.ObjectId.isValid(id)) return false;
    const result = await this.model.deleteOne({ _id: id }).exec();
    return result.deletedCount > 0;
  }

  /** Every Daily habit, plus every Specific Days habit whose
   * `selectedDays` includes `dayOfWeek` — Story 04-01's due-today query.
   * With `createdBefore`, only habits that already existed before that
   * instant — the catch-up sweep's "did this habit exist on that day?". */
  /**
   * Habits due on a calendar day: Daily ones, Specific Days ones whose
   * `selectedDays` include its weekday, and (Story 17-03) One time ones
   * whose `date` is that day. `createdBefore` limits it to habits that
   * already existed (the sweep).
   */
  async findDueOn(dayOfWeek: DayOfWeek, date: string, createdBefore?: Date): Promise<HabitDocument[]> {
    return this.model
      .find({
        $or: [
          { repeat: HabitRepeat.Daily },
          { repeat: HabitRepeat.SpecificDays, selectedDays: dayOfWeek },
          { repeat: HabitRepeat.Once, date },
        ],
        ...(createdBefore ? { createdAt: { $lt: createdBefore } } : {}),
      })
      .exec();
  }

  async findEarliestCreatedAt(): Promise<Date | null> {
    const oldest = await this.model.findOne().sort({ createdAt: 1 }).select({ createdAt: 1 }).exec();
    return oldest?.createdAt ?? null;
  }
}
