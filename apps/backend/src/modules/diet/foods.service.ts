import { Injectable } from '@nestjs/common';
import { FoodItemInputDto } from './dto/calculate.dto';
import { CalculatedItem, CalculateResult, FoodResponseDto } from './dto/food-response.dto';
import { normaliseFoodName, normaliseUnit, resolveGrams, round1 } from './food-matching';
import { Nutrients } from './food-seed';
import { FoodsRepository } from './foods.repository';
import { FoodDocument } from './schemas/food.schema';

const ZERO: Nutrients = { kcal: 0, protein: 0, carbs: 0, fat: 0, fibre: 0 };

@Injectable()
export class FoodsService {
  constructor(private readonly repository: FoodsRepository) {}

  async search(search: string | undefined, limit: number): Promise<FoodResponseDto[]> {
    const docs = await this.repository.search(search, limit);
    return docs.map((doc) => FoodResponseDto.from(doc));
  }

  /**
   * Story 18-01 — grams and nutrients for each typed item, from the food
   * table, plus totals. Unknown foods and units come back without numbers;
   * the rest still total (Criterion 5).
   */
  async calculate(items: FoodItemInputDto[]): Promise<CalculateResult> {
    const foods = await this.lookup(items.map((i) => i.food));
    const calculated = items.map((item) => calculateItem(item, foods.get(normaliseFoodName(item.food))));
    return { items: calculated, totals: sumNutrients(calculated.map((c) => c.nutrients)) };
  }

  /** Normalised typed name → food. */
  async lookup(names: string[]): Promise<Map<string, FoodDocument>> {
    const keys = [...new Set(names.map(normaliseFoodName).filter(Boolean))];
    const docs = await this.repository.findByMatchKeys(keys);
    const byKey = new Map<string, FoodDocument>();
    for (const key of keys) {
      // Prefer a food whose own name is the key over one that only has it as an alias.
      const exact = docs.find((d) => normaliseFoodName(d.name) === key);
      const any = docs.find((d) => d.matchKeys.includes(key));
      const found = exact ?? any;
      if (found) byKey.set(key, found);
    }
    return byKey;
  }
}

export function calculateItem(item: FoodItemInputDto, food: FoodDocument | undefined): CalculatedItem {
  const input = item.unit === undefined ? { food: item.food, amount: item.amount } : { food: item.food, amount: item.amount, unit: item.unit };
  if (!food) return { input, status: 'unknown', reason: 'food' };

  const base = { input, foodId: food._id.toString(), foodName: food.name };
  const resolved = resolveGrams(food, item.amount, normaliseUnit(item.unit));
  if (!resolved) return { ...base, status: 'unknown', reason: 'unit' };

  return {
    ...base,
    status: 'matched',
    unit: resolved.unit,
    grams: resolved.grams,
    nutrients: nutrientsFor(food.per100g, resolved.grams),
  };
}

export function nutrientsFor(per100g: Nutrients, grams: number): Nutrients {
  const f = grams / 100;
  return {
    kcal: round1(per100g.kcal * f),
    protein: round1(per100g.protein * f),
    carbs: round1(per100g.carbs * f),
    fat: round1(per100g.fat * f),
    fibre: round1((per100g.fibre ?? 0) * f),
  };
}

export function sumNutrients(list: (Nutrients | undefined)[]): Nutrients {
  const total = { ...ZERO };
  for (const n of list) {
    if (!n) continue;
    total.kcal += n.kcal;
    total.protein += n.protein;
    total.carbs += n.carbs;
    total.fat += n.fat;
    total.fibre += n.fibre;
  }
  return {
    kcal: round1(total.kcal),
    protein: round1(total.protein),
    carbs: round1(total.carbs),
    fat: round1(total.fat),
    fibre: round1(total.fibre),
  };
}
