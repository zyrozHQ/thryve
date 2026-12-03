import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { todayDateString } from '../habits/date.util';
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
      // Story 20-01 — done and skipped are exclusive, so marking done clears a skip.
      await this.model
        .findOneAndUpdate(
          { date },
          { $addToSet: { doneExerciseIds: exerciseId }, $pull: { skipped: { exerciseId } }, $setOnInsert: { date } },
          { upsert: true },
        )
        .exec();
    } else {
      await this.model.updateOne({ date }, { $pull: { doneExerciseIds: exerciseId } }).exec();
    }
  }

  /**
   * Story 20-01 — skips `exerciseId` on `date` with `reason`, replacing an
   * earlier skip of the same exercise (edit reason) and un-marking it done.
   * Three small writes rather than one: `$pull` and `$push` can't touch the
   * same array in a single update, and this is a single-user app.
   */
  async skipExercise(date: string, exerciseId: string, name: string, reason: string): Promise<void> {
    await this.model.updateOne({ date }, { $setOnInsert: { date } }, { upsert: true }).exec();
    await this.model.updateOne({ date }, { $pull: { doneExerciseIds: exerciseId, skipped: { exerciseId } } }).exec();
    await this.model.updateOne({ date }, { $push: { skipped: { exerciseId, name, reason, skippedAt: new Date() } } }).exec();
  }

  /** Story 20-01 — undo a skip; a no-op when it wasn't skipped. */
  async unskipExercise(date: string, exerciseId: string): Promise<void> {
    await this.model.updateOne({ date }, { $pull: { skipped: { exerciseId } } }).exec();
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

  /**
   * Story 06-04 — upserts since a selfie can be taken before any exercise
   * is marked done (no session document may exist yet). `returnDocument:
   * 'before'` hands back the pre-update document in the same atomic call
   * (never `null` unless this was a fresh insert), so the caller learns the
   * *previous* `selfieKey` to delete from storage without a separate read
   * racing the write.
   */
  async setSelfie(date: string, key: string): Promise<{ previousKey: string | null }> {
    const before = await this.model
      .findOneAndUpdate(
        { date },
        { $set: { selfieKey: key }, $setOnInsert: { date } },
        { upsert: true, returnDocument: 'before' },
      )
      .exec();
    return { previousKey: before?.selfieKey ?? null };
  }

  /**
   * Story 07-01 — every genuinely completed session up to yesterday, most
   * recent first (Criterion 1/3); today's date is always excluded even if
   * it happens to already be completed — that one lives on the Dashboard,
   * not the Ledger, per spec. Returns the *entire* matching set unpaginated
   * — the service applies the search filter (which needs each doc's
   * derived name, not a stored field) before paginating, and this app's
   * realistic volume (at most one session per calendar day) makes an
   * in-memory filter-then-paginate step perfectly fine rather than pushing
   * a derived-field match down into the query.
   */
  async findManyCompleted(from?: string, to?: string): Promise<WorkoutSessionDocument[]> {
    const dateFilter: Record<string, string> = { $ne: todayDateString() };
    if (from) dateFilter.$gte = from;
    if (to) dateFilter.$lte = to;

    return this.model
      .find({ completedAt: { $ne: null }, date: dateFilter })
      .sort({ date: -1 })
      .exec();
  }

  /**
   * Story 07-02 — a session document can exist (e.g. a selfie taken
   * mid-workout) without ever having been completed; that's not yet a
   * logged historical entry, so it 404s here the same as an unknown id.
   * Invalid-format ids are checked up front (never thrown as a Mongoose
   * `CastError`) for the same reason `ExercisesRepository.findById` does —
   * "unknown id" and "malformed id" end up the same 404 path either way.
   */
  async findCompletedById(id: string): Promise<WorkoutSessionDocument | null> {
    if (!Types.ObjectId.isValid(id)) return null;
    return this.model.findOne({ _id: id, completedAt: { $ne: null } }).exec();
  }

  /** Story 08-02 — which of `dates` have a genuinely completed session. */
  async findLoggedDates(dates: string[]): Promise<Set<string>> {
    const docs = await this.model.find({ date: { $in: dates }, completedAt: { $ne: null } }, { date: 1 }).exec();
    return new Set(docs.map((doc) => doc.date));
  }
}
