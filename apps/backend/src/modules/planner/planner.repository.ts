import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DayOfWeek } from '../habits/schemas/habit.schema';
import { PlannerEntryUpdate } from './dto/update-planner-exercise.dto';
import { PlannerDay, PlannerDayDocument, PlannerEntry } from './schemas/planner-day.schema';

@Injectable()
export class PlannerRepository {
  constructor(@InjectModel(PlannerDay.name) private model: Model<PlannerDayDocument>) {}

  /** `null` for a day with no plan document yet — Criterion 3's empty state. */
  async findByDay(day: DayOfWeek): Promise<PlannerDayDocument | null> {
    return this.model.findOne({ day }).exec();
  }

  /**
   * Appends at the end (Story 05-02, Criterion 4/9 — no reorder/insert-
   * position support exists). `upsert: true` creates the day's document
   * lazily on its first-ever write (Story 05-01's schema comment) — the
   * `!` is safe because `upsert` + `returnDocument: 'after'` always returns
   * the resulting document, never `null`.
   */
  async appendEntry(day: DayOfWeek, entry: PlannerEntry): Promise<PlannerDayDocument> {
    const updated = await this.model
      .findOneAndUpdate(
        { day },
        { $push: { entries: entry }, $setOnInsert: { day } },
        { upsert: true, returnDocument: 'after' },
      )
      .exec();
    return updated!;
  }

  /**
   * Story 05-03 — patches only the fields present in `updates`, addressing
   * one entry within the day's array via the positional `$` operator.
   * `null` when the day or that specific entry doesn't exist (no upsert —
   * unlike `appendEntry`, there's nothing sensible to create here).
   */
  async updateEntry(day: DayOfWeek, entryId: string, updates: PlannerEntryUpdate): Promise<PlannerDayDocument | null> {
    const setFields: Record<string, unknown> = {};
    if (updates.sets !== undefined) setFields['entries.$.sets'] = updates.sets;
    if (updates.reps !== undefined) setFields['entries.$.reps'] = updates.reps;
    if (updates.weight !== undefined) setFields['entries.$.weight'] = updates.weight;
    if (updates.cardio !== undefined) setFields['entries.$.cardio'] = updates.cardio;

    // MongoDB rejects a literal empty `$set` — an all-omitted-fields PATCH
    // is a valid (if pointless) request, so just read back the entry as-is
    // rather than sending a malformed update.
    if (Object.keys(setFields).length === 0) {
      return this.model.findOne({ day, 'entries._id': entryId }).exec();
    }

    return this.model
      .findOneAndUpdate({ day, 'entries._id': entryId }, { $set: setFields }, { returnDocument: 'after' })
      .exec();
  }

  /**
   * Story 05-04 — `null` if the day or that specific entry doesn't exist,
   * which the service reads as "not found." A single atomic op is enough
   * here (unlike `updateEntry`, there's no empty-`$pull` edge case to
   * guard against).
   */
  async removeEntry(day: DayOfWeek, entryId: string): Promise<PlannerDayDocument | null> {
    return this.model
      .findOneAndUpdate({ day, 'entries._id': entryId }, { $pull: { entries: { _id: entryId } } }, { returnDocument: 'after' })
      .exec();
  }

  /** Story 17-04 — replaces a weekday's whole list (creating the day's
   * document if it has none yet). */
  async replaceEntries(day: DayOfWeek, entries: PlannerEntry[]): Promise<void> {
    await this.model.updateOne({ day }, { $set: { entries }, $setOnInsert: { day } }, { upsert: true }).exec();
  }
}
