import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

/**
 * Story 18-01 — one food in the diet food table. Nutrients are per 100 g;
 * `servings` name the portions a person types ("dosa", "bowl", "egg") with
 * their weight. `matchKeys` (normalised name + aliases) is what a typed food
 * is looked up by. Seeded from INDB / USDA (`pnpm run seed:foods`); a
 * re-seed never overwrites a field listed in `editedFields` or a `custom`
 * food — the same rule as exercises (Story 13-01).
 */
@Schema({ _id: false })
export class FoodNutrients {
  @Prop({ required: true, min: 0 })
  kcal!: number;

  @Prop({ required: true, min: 0 })
  protein!: number;

  @Prop({ required: true, min: 0 })
  carbs!: number;

  @Prop({ required: true, min: 0 })
  fat!: number;

  @Prop({ required: true, min: 0, default: 0 })
  fibre!: number;
}
const FoodNutrientsSchema = SchemaFactory.createForClass(FoodNutrients);

@Schema({ _id: false })
export class FoodServing {
  @Prop({ required: true, trim: true })
  unit!: string;

  @Prop({ required: true, min: 0 })
  grams!: number;
}
const FoodServingSchema = SchemaFactory.createForClass(FoodServing);

@Schema({ timestamps: true, collection: 'foods' })
export class Food {
  @Prop({ required: true, unique: true, trim: true })
  name!: string;

  @Prop({ type: [String], default: [] })
  aliases!: string[];

  @Prop({ type: [String], default: [], index: true })
  matchKeys!: string[];

  @Prop({ required: true, enum: ['indb', 'usda', 'custom'] })
  source!: 'indb' | 'usda' | 'custom';

  @Prop({ type: String, default: null })
  sourceCode!: string | null;

  @Prop({ type: FoodNutrientsSchema, required: true })
  per100g!: FoodNutrients;

  @Prop({ type: [FoodServingSchema], default: [] })
  servings!: FoodServing[];

  @Prop({ type: String, default: null })
  defaultServing!: string | null;

  @Prop({ default: false })
  needsReview!: boolean;

  @Prop({ type: [String], default: [] })
  reviewReasons!: string[];

  @Prop({ type: [String], default: [] })
  editedFields!: string[];

  @Prop({ type: Date, default: null })
  deletedAt!: Date | null;
}

export type FoodDocument = HydratedDocument<Food>;
export const FoodSchema = SchemaFactory.createForClass(Food);
