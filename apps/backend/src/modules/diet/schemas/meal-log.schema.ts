import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

/**
 * Story 18-05 — what was actually eaten. A `meal` entry is one per planned
 * meal per date (eaten as planned, or typed items); an `extra` entry is food
 * outside the plan. Item nutrients are **not** stored: they are computed on
 * read from the food table, so a food added or corrected later fixes past
 * logs. A log keeps its own meal name/time and, for "as planned", a copy of
 * the option's numbers, so later plan edits never rewrite history.
 */
@Schema({ _id: false })
export class LoggedFoodItem {
  /** As typed or picked ("dosa", "Whole egg"). */
  @Prop({ required: true, trim: true })
  food!: string;

  @Prop({ required: true, min: 0 })
  amount!: number;

  @Prop({ type: String, default: null })
  unit!: string | null;
}
const LoggedFoodItemSchema = SchemaFactory.createForClass(LoggedFoodItem);

@Schema({ _id: false })
export class PlannedMacros {
  @Prop({ required: true })
  kcal!: number;

  @Prop({ required: true })
  protein!: number;

  @Prop({ required: true })
  carbs!: number;

  @Prop({ required: true })
  fat!: number;
}
const PlannedMacrosSchema = SchemaFactory.createForClass(PlannedMacros);

@Schema({ timestamps: true, collection: 'meal_logs' })
export class MealLog {
  @Prop({ required: true, index: true })
  date!: string;

  @Prop({ required: true, enum: ['meal', 'extra'] })
  entryType!: 'meal' | 'extra';

  /** The plan meal's id (`meal` entries only). */
  @Prop({ type: String, default: null })
  mealId!: string | null;

  @Prop({ type: String, default: null })
  mealName!: string | null;

  @Prop({ type: String, default: null })
  mealTime!: string | null;

  @Prop({ required: true, enum: ['as_planned', 'items'] })
  kind!: 'as_planned' | 'items';

  @Prop({ type: String, default: null })
  optionLabel!: string | null;

  /** The option's numbers when eaten as planned. */
  @Prop({ type: PlannedMacrosSchema, default: null })
  planned!: PlannedMacros | null;

  @Prop({ type: [LoggedFoodItemSchema], default: [] })
  items!: LoggedFoodItem[];

  @Prop({ type: String, default: null })
  rawText!: string | null;

  createdAt!: Date;
}

export type MealLogDocument = HydratedDocument<MealLog>;
export const MealLogSchema = SchemaFactory.createForClass(MealLog);
MealLogSchema.index({ date: 1, mealId: 1 }, { unique: true, partialFilterExpression: { entryType: 'meal' } });
