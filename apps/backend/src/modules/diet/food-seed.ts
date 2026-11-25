import { normaliseFoodName, Serving } from './food-matching';

export type FoodSource = 'indb' | 'usda' | 'custom';

export interface Nutrients {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  fibre: number;
}

/**
 * Story 18-01 — one row of `dataset/diet/foods.json`, as written by
 * `dataset/scripts/build_food_table.py` from INDB and USDA. A serving has
 * either its weight in grams (USDA portions, hand overrides) or its kcal
 * (INDB gives per-serving values but no serving weight).
 */
export interface RawFood {
  name: string;
  aliases: string[];
  source: FoodSource;
  sourceCode: string | null;
  per100g: Nutrients;
  servings: { unit: string; grams?: number; kcal?: number }[];
  defaultServing?: string;
}

export interface FoodSeed {
  name: string;
  aliases: string[];
  matchKeys: string[];
  source: FoodSource;
  sourceCode: string | null;
  per100g: Nutrients;
  servings: Serving[];
  defaultServing: string | null;
  needsReview: boolean;
  reviewReasons: string[];
}

const MAX_SERVING_KCAL = 1000;
const MIN_SERVING_GRAMS = 10;
const MAX_SERVING_GRAMS = 1000;

/**
 * Builds a food document from a raw row. INDB serving weights are derived
 * (`serving kcal ÷ kcal per 100 g × 100`) and checked, because some INDB
 * per-serving values are clearly wrong (a 4,649 kcal bowl of curry): such
 * rows are still imported, flagged `needsReview` for the admin.
 */
export function toFoodSeed(raw: RawFood): FoodSeed {
  const reasons: string[] = [];
  const servings: Serving[] = [];

  for (const s of raw.servings) {
    let grams: number | null = null;
    if (typeof s.grams === 'number' && s.grams > 0) {
      grams = s.grams;
    } else if (typeof s.kcal === 'number' && s.kcal > 0 && raw.per100g.kcal > 0) {
      grams = Math.round((s.kcal / raw.per100g.kcal) * 100);
    }
    if (grams === null) continue;

    if (grams < MIN_SERVING_GRAMS || grams > MAX_SERVING_GRAMS) {
      reasons.push(`serving grams out of range (${s.unit})`);
    }
    if ((grams * raw.per100g.kcal) / 100 > MAX_SERVING_KCAL) {
      reasons.push(`serving over 1000 kcal (${s.unit})`);
    }
    servings.push({ unit: s.unit, grams });
  }

  if (servings.length === 0) reasons.push('no serving unit');
  // Values typed by hand (paneer, soya chunks…) rather than read from INDB/USDA.
  if (raw.sourceCode === 'estimate') reasons.push('estimated — check');

  const defaultServing =
    raw.defaultServing && servings.some((s) => s.unit === raw.defaultServing)
      ? raw.defaultServing
      : (servings[0]?.unit ?? null);

  return {
    name: raw.name,
    aliases: raw.aliases,
    matchKeys: matchKeysFor(raw.name, raw.aliases),
    source: raw.source,
    sourceCode: raw.sourceCode,
    per100g: raw.per100g,
    servings,
    defaultServing,
    needsReview: reasons.length > 0,
    reviewReasons: reasons,
  };
}

/** Normalised name + aliases, de-duplicated, in order — what `calculate`
 * looks a typed food up by. */
export function matchKeysFor(name: string, aliases: string[]): string[] {
  const keys: string[] = [];
  for (const value of [name, ...aliases]) {
    const key = normaliseFoodName(value);
    if (key && !keys.includes(key)) keys.push(key);
  }
  return keys;
}
