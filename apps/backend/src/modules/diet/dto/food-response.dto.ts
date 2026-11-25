import { Nutrients } from '../food-seed';
import { Serving } from '../food-matching';
import { FoodDocument } from '../schemas/food.schema';

/** Story 18-01 — a food as the iPhone picker and the admin see it. */
export class FoodResponseDto {
  id!: string;
  name!: string;
  aliases!: string[];
  source!: string;
  sourceCode!: string | null;
  per100g!: Nutrients;
  servings!: Serving[];
  defaultServing!: string | null;
  needsReview!: boolean;
  reviewReasons!: string[];
  editedFields!: string[];

  static from(doc: FoodDocument): FoodResponseDto {
    const dto = new FoodResponseDto();
    dto.id = doc._id.toString();
    dto.name = doc.name;
    dto.aliases = doc.aliases ?? [];
    dto.source = doc.source;
    dto.sourceCode = doc.sourceCode ?? null;
    dto.per100g = {
      kcal: doc.per100g.kcal,
      protein: doc.per100g.protein,
      carbs: doc.per100g.carbs,
      fat: doc.per100g.fat,
      fibre: doc.per100g.fibre ?? 0,
    };
    dto.servings = (doc.servings ?? []).map((s) => ({ unit: s.unit, grams: s.grams }));
    dto.defaultServing = doc.defaultServing ?? null;
    dto.needsReview = doc.needsReview ?? false;
    dto.reviewReasons = doc.reviewReasons ?? [];
    dto.editedFields = doc.editedFields ?? [];
    return dto;
  }
}

export interface CalculatedItem {
  input: { food: string; amount: number; unit?: string };
  status: 'matched' | 'unknown';
  reason?: 'food' | 'unit';
  foodId?: string;
  foodName?: string;
  unit?: string;
  grams?: number;
  nutrients?: Nutrients;
}

export interface CalculateResult {
  items: CalculatedItem[];
  totals: Nutrients;
}
