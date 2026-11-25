/**
 * Story 18-01 — how a typed food name and unit are matched to the food table.
 * Deliberately simple and predictable: exact name, alias, then this
 * normalised form. Near-misses are fixed by adding an alias in the admin
 * (18-03), not by fuzzy matching.
 */

/** Lower case, punctuation removed, spaces collapsed, and a plural "s"
 * dropped from the last word ("egg whites" → "egg white", "idlis" → "idli";
 * not "glass" or short words like "dal"). */
export function normaliseFoodName(name: string): string {
  const words = name
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return '';
  const last = words[words.length - 1];
  if (last.length > 3 && last.endsWith('s') && !last.endsWith('ss')) {
    words[words.length - 1] = last.slice(0, -1);
  }
  return words.join(' ');
}

const UNIT_SYNONYMS: Record<string, string> = {
  g: 'g',
  gm: 'g',
  gms: 'g',
  gram: 'g',
  grams: 'g',
  // Liquids are logged in ml; treated as grams (density ≈ 1) — close enough
  // for milk, buttermilk, juice and dal at this app's accuracy.
  ml: 'g',
  mls: 'g',
  piece: 'piece',
  pieces: 'piece',
  pc: 'piece',
  pcs: 'piece',
  no: 'piece',
  nos: 'piece',
  number: 'piece',
  tbsp: 'tablespoon',
  tablespoons: 'tablespoon',
  tsp: 'teaspoon',
  teaspoons: 'teaspoon',
};

/** `null` when no unit was given — the food's default serving applies. */
export function normaliseUnit(unit: string | null | undefined): string | null {
  if (!unit) return null;
  const cleaned = unit.toLowerCase().replace(/[^a-z\s]/g, '').trim().replace(/\s+/g, ' ');
  if (!cleaned) return null;
  if (UNIT_SYNONYMS[cleaned]) return UNIT_SYNONYMS[cleaned];
  return normaliseFoodName(cleaned);
}

export interface Serving {
  unit: string;
  grams: number;
}

interface SizedFood {
  servings: Serving[];
  defaultServing: string | null;
}

/**
 * Turns `amount` of `unit` (already normalised) into grams for `food`.
 * No unit, or "piece", means the default serving (2 dosa = 2 × the dosa
 * serving). `null` when the food has no such serving.
 */
export function resolveGrams(food: SizedFood, amount: number, unit: string | null): Serving | null {
  if (unit === 'g') return { unit: 'g', grams: round1(amount) };

  const wanted = unit === null || unit === 'piece' ? food.defaultServing : unit;
  if (!wanted) return null;

  const key = normaliseFoodName(wanted);
  const serving = food.servings.find((s) => normaliseFoodName(s.unit) === key);
  if (!serving) return null;
  return { unit: serving.unit, grams: round1(amount * serving.grams) };
}

export function round1(value: number): number {
  return Math.round(value * 10) / 10;
}
