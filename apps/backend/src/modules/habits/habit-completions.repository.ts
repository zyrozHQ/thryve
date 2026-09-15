import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CompletionStatus, HabitCompletion, HabitCompletionDocument } from './schemas/habit-completion.schema';

@Injectable()
export class HabitCompletionsRepository {
  constructor(@InjectModel(HabitCompletion.name) private model: Model<HabitCompletionDocument>) {}

  /** Upsert — safe to call repeatedly for the same habit+date without
   * creating duplicates or throwing on the unique index (Story 04-02's
   * "idempotent-safe" re-mark requirement). */
  async markDone(habitId: string, date: string): Promise<HabitCompletionDocument> {
    return this.model
      .findOneAndUpdate(
        { habitId, date },
        { habitId, date, status: CompletionStatus.Done },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
      )
      .exec();
  }

  /** A plain `deleteOne` — deleting a row that doesn't exist is already a
   * safe no-op, giving the un-mark side of "idempotent-safe" for free. */
  async unmark(habitId: string, date: string): Promise<void> {
    await this.model.deleteOne({ habitId, date }).exec();
  }

  /** Cascade-delete for `DELETE /habits/:id` — see `HabitsRepository.delete`'s
   * doc comment; this collection didn't exist when that method was
   * written, so it deferred this. */
  async deleteAllForHabit(habitId: string): Promise<void> {
    await this.model.deleteMany({ habitId }).exec();
  }

  /** Every habit id with a completion entry on `date` — used by
   * `HabitsService.findDue` to merge real `isDone` state into the due
   * list, rather than the client having no way to know what's already
   * checked off after a fresh load. */
  async findDoneHabitIds(date: string): Promise<Set<string>> {
    const docs = await this.model.find({ date }, { habitId: 1 }).exec();
    return new Set(docs.map((doc) => doc.habitId.toString()));
  }
}
