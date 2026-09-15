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
    const { selectedDays, ...rest } = data;
    const update: Record<string, unknown> = { $set: rest };
    if ('selectedDays' in data) {
      if (selectedDays === undefined) {
        update.$unset = { selectedDays: '' };
      } else {
        (update.$set as Record<string, unknown>).selectedDays = selectedDays;
      }
    }
    return this.model.findOneAndUpdate({ _id: id }, update, { returnDocument: 'after' }).exec();
  }

  /**
   * Hard delete — see the schema's doc comment on why habits deliberately
   * skip this repo's usual soft-delete convention (Story 03-03,
   * `docs/spec/spec.md#08`'s DELETE HABIT flow: an irreversible,
   * confirmed action). Returns whether a document was actually removed,
   * so the service can tell "deleted" from "already gone" (404).
   *
   * Does NOT yet cascade-delete completion/missed tracking entries — that
   * collection doesn't exist until Epic 04. Revisit this method once it
   * does (Story 03-03's own Backend Task calls this out).
   */
  async delete(id: string): Promise<boolean> {
    if (!Types.ObjectId.isValid(id)) return false;
    const result = await this.model.deleteOne({ _id: id }).exec();
    return result.deletedCount > 0;
  }

  /** Every Daily habit, plus every Specific Days habit whose
   * `selectedDays` includes `dayOfWeek` — Story 04-01's due-today query. */
  async findDueOn(dayOfWeek: DayOfWeek): Promise<HabitDocument[]> {
    return this.model
      .find({
        $or: [{ repeat: HabitRepeat.Daily }, { repeat: HabitRepeat.SpecificDays, selectedDays: dayOfWeek }],
      })
      .exec();
  }
}
