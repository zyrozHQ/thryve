import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { StreakEntry } from './habit-streak.calculator';
import { CompletionStatus, HabitCompletion, HabitCompletionDocument } from './schemas/habit-completion.schema';

@Injectable()
export class HabitCompletionsRepository {
  constructor(@InjectModel(HabitCompletion.name) private model: Model<HabitCompletionDocument>) {}

  /**
   * Upsert — safe to call repeatedly for the same habit+date without
   * creating duplicates or throwing on the unique index (Story 04-02's
   * "idempotent-safe" re-mark requirement).
   *
   * `habitId` is cast to a real `Types.ObjectId` explicitly — a plain
   * string passed to `findOneAndUpdate`'s *update* document (as opposed to
   * its filter) is NOT cast against the schema when it creates a brand
   * new document via `upsert`, so without this the stored `habitId` would
   * silently be a string, not an ObjectId. That mismatch is exactly what
   * broke `markMissedForHabits`'s upsert below when it was first written
   * with a proper ObjectId filter — it couldn't find this method's
   * string-typed rows, so it inserted a *second*, differently-typed
   * document for the same habit+date instead of correctly no-opping.
   */
  async markDone(habitId: string, date: string): Promise<HabitCompletionDocument> {
    const objectId = new Types.ObjectId(habitId);
    return this.model
      .findOneAndUpdate(
        { habitId: objectId, date },
        { habitId: objectId, date, status: CompletionStatus.Done },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
      )
      .exec();
  }

  /** A plain `deleteOne` — deleting a row that doesn't exist is already a
   * safe no-op, giving the un-mark side of "idempotent-safe" for free. */
  async unmark(habitId: string, date: string): Promise<void> {
    await this.model.deleteOne({ habitId: new Types.ObjectId(habitId), date }).exec();
  }

  /** Cascade-delete for `DELETE /habits/:id` — see `HabitsRepository.delete`'s
   * doc comment; this collection didn't exist when that method was
   * written, so it deferred this. */
  async deleteAllForHabit(habitId: string): Promise<void> {
    await this.model.deleteMany({ habitId: new Types.ObjectId(habitId) }).exec();
  }

  /** Every habit id with a completion entry on `date` — used by
   * `HabitsService.findDue` to merge real `isDone` state into the due
   * list, rather than the client having no way to know what's already
   * checked off after a fresh load. */
  async findDoneHabitIds(date: string): Promise<Set<string>> {
    const docs = await this.model.find({ date }, { habitId: 1 }).exec();
    return new Set(docs.map((doc) => doc.habitId.toString()));
  }

  /** Every entry (done or missed) ever written for `habitId` — the raw
   * material `computeStreak` walks backward through. Small enough per
   * habit for a personal app that fetching everything at once is simpler
   * than a bounded/paginated query. */
  async findAllForHabit(habitId: string): Promise<StreakEntry[]> {
    const docs = await this.model.find({ habitId: new Types.ObjectId(habitId) }, { date: 1, status: 1 }).exec();
    return docs.map((doc) => ({ date: doc.date, status: doc.status }));
  }

  /**
   * `HabitSweepService`'s end-of-day write — one `Missed` entry per habit
   * id that was due on `date`, but only where no entry (done or missed)
   * already exists. `$setOnInsert` inside an upsert only applies when a
   * new document is actually created, so this is idempotent-safe (re-
   * running the sweep for the same date is a no-op) and never overwrites
   * a real completion.
   */
  async markMissedForHabits(habitIds: string[], date: string): Promise<void> {
    if (habitIds.length === 0) return;
    await this.model.bulkWrite(
      habitIds.map((habitId) => {
        const objectId = new Types.ObjectId(habitId);
        return {
          updateOne: {
            filter: { habitId: objectId, date },
            update: { $setOnInsert: { habitId: objectId, date, status: CompletionStatus.Missed } },
            upsert: true,
          },
        };
      }),
    );
  }
}
