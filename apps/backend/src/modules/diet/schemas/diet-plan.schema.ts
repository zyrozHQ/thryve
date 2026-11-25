import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

/**
 * Story 18-02 — the diet plan, in three layers like workouts: one `default`
 * day, optional `weekday` plans (key "mon"…"sun") and optional `date` plans
 * (key "YYYY-MM-DD"). For a date the effective plan is date > weekday >
 * default, each replacing the whole day. Meal `_id`s stay stable across
 * saves so meal logs (18-05) can point at them.
 */
@Schema({ _id: false })
export class MealOption {
  @Prop({ required: true, trim: true })
  label!: string;

  @Prop({ required: true, trim: true })
  description!: string;

  @Prop({ required: true, min: 0 })
  kcal!: number;

  @Prop({ required: true, min: 0 })
  protein!: number;

  @Prop({ required: true, min: 0 })
  carbs!: number;

  @Prop({ required: true, min: 0 })
  fat!: number;
}
const MealOptionSchema = SchemaFactory.createForClass(MealOption);

@Schema()
export class PlanMeal {
  _id!: Types.ObjectId;

  @Prop({ required: true })
  time!: string;

  @Prop({ required: true, trim: true })
  name!: string;

  @Prop({ type: [MealOptionSchema], default: [] })
  options!: MealOption[];

  @Prop({ type: String, default: null })
  prepNote!: string | null;
}
const PlanMealSchema = SchemaFactory.createForClass(PlanMeal);

export type DietPlanKind = 'default' | 'weekday' | 'date';

@Schema({ timestamps: true, collection: 'diet_plans' })
export class DietPlan {
  @Prop({ required: true, enum: ['default', 'weekday', 'date'] })
  kind!: DietPlanKind;

  /** "default", a weekday ("mon"), or a date ("YYYY-MM-DD"). */
  @Prop({ required: true })
  key!: string;

  @Prop({ type: [PlanMealSchema], default: [] })
  meals!: PlanMeal[];
}

export type DietPlanDocument = HydratedDocument<DietPlan>;
export const DietPlanSchema = SchemaFactory.createForClass(DietPlan);
DietPlanSchema.index({ kind: 1, key: 1 }, { unique: true });

/** Story 18-02 — the ordered food rules ("No added sugar"). One document. */
@Schema({ timestamps: true, collection: 'diet_rules' })
export class DietRules {
  @Prop({ required: true, unique: true, default: 'rules' })
  key!: string;

  @Prop({ type: [String], default: [] })
  rules!: string[];
}

export type DietRulesDocument = HydratedDocument<DietRules>;
export const DietRulesSchema = SchemaFactory.createForClass(DietRules);
