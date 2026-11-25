import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlannerEntryUpdate } from './dto/update-planner-exercise.dto';
import { DatedPlan, DatedPlanDocument } from './schemas/dated-plan.schema';
import { PlannerEntry } from './schemas/planner-day.schema';

/** Story 17-01 — data access for one-time plans (`dated_plans`). */
@Injectable()
export class DatedPlansRepository {
  constructor(@InjectModel(DatedPlan.name) private model: Model<DatedPlanDocument>) {}

  /** `null` when the date has no one-time plan (its weekday's plan applies). */
  async findByDate(date: string): Promise<DatedPlanDocument | null> {
    return this.model.findOne({ date }).exec();
  }

  async findByDates(dates: string[]): Promise<DatedPlanDocument[]> {
    return this.model.find({ date: { $in: dates } }).exec();
  }

  /** Replaces the whole list for `date`, creating the document if needed. */
  async replace(date: string, entries: PlannerEntry[]): Promise<DatedPlanDocument> {
    const updated = await this.model
      .findOneAndUpdate({ date }, { $set: { entries }, $setOnInsert: { date } }, { upsert: true, returnDocument: 'after' })
      .exec();
    return updated!;
  }

  async deleteByDate(date: string): Promise<void> {
    await this.model.deleteOne({ date }).exec();
  }

  /** Story 17-02 — appends one entry to an existing plan. */
  async appendEntry(date: string, entry: PlannerEntry): Promise<void> {
    await this.model.updateOne({ date }, { $push: { entries: entry } }).exec();
  }

  /** Story 17-02 — patches only the fields present; `null` if the date or
   * entry doesn't exist. */
  async updateEntry(date: string, entryId: string, updates: PlannerEntryUpdate): Promise<DatedPlanDocument | null> {
    const setFields: Record<string, unknown> = {};
    if (updates.sets !== undefined) setFields['entries.$.sets'] = updates.sets;
    if (updates.reps !== undefined) setFields['entries.$.reps'] = updates.reps;
    if (updates.weight !== undefined) setFields['entries.$.weight'] = updates.weight;
    if (updates.cardio !== undefined) setFields['entries.$.cardio'] = updates.cardio;
    if (Object.keys(setFields).length === 0) {
      return this.model.findOne({ date, 'entries._id': entryId }).exec();
    }
    return this.model
      .findOneAndUpdate({ date, 'entries._id': entryId }, { $set: setFields }, { returnDocument: 'after' })
      .exec();
  }

  /** Story 17-02 — swap: points one entry at another exercise, in place. */
  async setEntryExercise(date: string, entryId: string, exerciseId: string): Promise<DatedPlanDocument | null> {
    return this.model
      .findOneAndUpdate(
        { date, 'entries._id': entryId },
        { $set: { 'entries.$.exerciseId': new Types.ObjectId(exerciseId) } },
        { returnDocument: 'after' },
      )
      .exec();
  }

  async removeEntry(date: string, entryId: string): Promise<void> {
    await this.model.updateOne({ date }, { $pull: { entries: { _id: new Types.ObjectId(entryId) } } }).exec();
  }
}
