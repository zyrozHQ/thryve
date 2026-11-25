import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { MealLog, MealLogDocument } from './schemas/meal-log.schema';

@Injectable()
export class MealLogsRepository {
  constructor(@InjectModel(MealLog.name) private model: Model<MealLogDocument>) {}

  async findForDate(date: string): Promise<MealLogDocument[]> {
    return this.model.find({ date }).sort({ mealTime: 1, createdAt: 1 }).exec();
  }

  /** One `meal` entry per meal per date — created or replaced. */
  async upsertMeal(date: string, mealId: string, data: Partial<MealLog>): Promise<void> {
    await this.model
      .findOneAndUpdate(
        { date, entryType: 'meal', mealId },
        { $set: { ...data, date, entryType: 'meal', mealId } },
        { upsert: true, runValidators: true },
      )
      .exec();
  }

  async deleteMeal(date: string, mealId: string): Promise<void> {
    await this.model.deleteOne({ date, entryType: 'meal', mealId }).exec();
  }

  async addExtra(date: string, data: Partial<MealLog>): Promise<void> {
    await this.model.create({ ...data, date, entryType: 'extra', kind: 'items' });
  }

  async deleteExtra(date: string, id: string): Promise<boolean> {
    if (!Types.ObjectId.isValid(id)) return false;
    const result = await this.model.deleteOne({ _id: id, date, entryType: 'extra' }).exec();
    return result.deletedCount > 0;
  }

  /** Story 18-03 — every typed item, for the admin's "Unknown in logs". */
  async allItems(): Promise<{ date: string; food: string }[]> {
    const docs = await this.model.find({ kind: 'items' }, { date: 1, items: 1 }).lean().exec();
    return docs.flatMap((d) => (d.items ?? []).map((i) => ({ date: d.date, food: i.food })));
  }
}
