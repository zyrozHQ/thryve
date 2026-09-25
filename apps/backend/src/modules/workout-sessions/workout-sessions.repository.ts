import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { WorkoutSession, WorkoutSessionDocument } from './schemas/workout-session.schema';

@Injectable()
export class WorkoutSessionsRepository {
  constructor(@InjectModel(WorkoutSession.name) private model: Model<WorkoutSessionDocument>) {}

  /** `null` for a date with no session document at all yet. */
  async findByDate(date: string): Promise<WorkoutSessionDocument | null> {
    return this.model.findOne({ date }).exec();
  }

  /**
   * `$addToSet` makes marking done idempotent (no duplicate entries from
   * repeated identical calls) and creates the date's document lazily on
   * first use. Un-marking never upserts — nothing to remove from a
   * document that doesn't exist yet is simply a no-op.
   */
  async setExerciseDone(date: string, exerciseId: string, isDone: boolean): Promise<void> {
    if (isDone) {
      await this.model
        .findOneAndUpdate({ date }, { $addToSet: { doneExerciseIds: exerciseId }, $setOnInsert: { date } }, { upsert: true })
        .exec();
    } else {
      await this.model.updateOne({ date }, { $pull: { doneExerciseIds: exerciseId } }).exec();
    }
  }

  /**
   * Story 06-05 — sets (or re-sets) `completedAt`; the day's single
   * Ledger/Session Detail entry is just this same per-date document, so
   * "update in place, never a duplicate" (Criterion 5) is inherent to the
   * `date` unique index, not something this method has to enforce itself.
   */
  async markCompleted(date: string): Promise<WorkoutSessionDocument> {
    const updated = await this.model
      .findOneAndUpdate({ date }, { $set: { completedAt: new Date() } }, { upsert: true, returnDocument: 'after' })
      .exec();
    return updated!;
  }
}
