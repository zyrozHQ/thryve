import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DietPlan, DietPlanDocument, DietPlanKind, DietRules, DietRulesDocument, PlanMeal } from './schemas/diet-plan.schema';

@Injectable()
export class DietPlansRepository {
  constructor(
    @InjectModel(DietPlan.name) private plans: Model<DietPlanDocument>,
    @InjectModel(DietRules.name) private rules: Model<DietRulesDocument>,
  ) {}

  async findAll(): Promise<DietPlanDocument[]> {
    return this.plans.find().sort({ kind: 1, key: 1 }).exec();
  }

  /** The default plan, the given weekdays' plans and the given dates' plans — everything a range needs in one query. */
  async findForKeys(weekdays: string[], dates: string[]): Promise<DietPlanDocument[]> {
    return this.plans
      .find({
        $or: [{ kind: 'default' }, { kind: 'weekday', key: { $in: weekdays } }, { kind: 'date', key: { $in: dates } }],
      })
      .exec();
  }

  async upsert(kind: DietPlanKind, key: string, meals: Partial<PlanMeal>[]): Promise<DietPlanDocument> {
    return this.plans
      .findOneAndUpdate({ kind, key }, { $set: { meals }, $setOnInsert: { kind, key } }, { upsert: true, returnDocument: 'after', runValidators: true })
      .exec();
  }

  async delete(kind: DietPlanKind, key: string): Promise<boolean> {
    const result = await this.plans.deleteOne({ kind, key }).exec();
    return result.deletedCount > 0;
  }

  async getRules(): Promise<string[]> {
    const doc = await this.rules.findOne({ key: 'rules' }).exec();
    return doc?.rules ?? [];
  }

  async setRules(rules: string[]): Promise<string[]> {
    const doc = await this.rules
      .findOneAndUpdate({ key: 'rules' }, { $set: { rules }, $setOnInsert: { key: 'rules' } }, { upsert: true, returnDocument: 'after' })
      .exec();
    return doc.rules;
  }
}
