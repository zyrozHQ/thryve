/** Story 18-03 — the diet API's shapes (see the backend's diet module). */

export interface MealOption {
  label: string;
  description: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface PlanMeal {
  id?: string;
  time: string;
  name: string;
  options: MealOption[];
  prepNote: string | null;
}

export interface DietPlan {
  kind: 'default' | 'weekday' | 'date';
  key: string;
  day?: string;
  date?: string;
  meals: PlanMeal[];
}

export interface DietPlans {
  default: DietPlan | null;
  weekdays: DietPlan[];
  dates: DietPlan[];
}

export type DietTarget = { kind: 'default' } | { kind: 'weekday'; day: WeekdayKey } | { kind: 'date'; date: string };

export type WeekdayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export const WEEKDAYS: { key: WeekdayKey; label: string }[] = [
  { key: 'mon', label: 'Monday' },
  { key: 'tue', label: 'Tuesday' },
  { key: 'wed', label: 'Wednesday' },
  { key: 'thu', label: 'Thursday' },
  { key: 'fri', label: 'Friday' },
  { key: 'sat', label: 'Saturday' },
  { key: 'sun', label: 'Sunday' },
];

export function targetLabel(target: DietTarget): string {
  if (target.kind === 'default') return 'Default day';
  if (target.kind === 'weekday') return WEEKDAYS.find((w) => w.key === target.day)?.label ?? target.day;
  return target.date;
}

export function targetPath(target: DietTarget): string {
  if (target.kind === 'default') return '/admin/diet/default';
  if (target.kind === 'weekday') return `/admin/diet/weekdays/${target.day}`;
  return `/admin/diet/dates/${target.date}`;
}

/** The plan saved for exactly this target, if any (no fallback). */
export function ownPlan(plans: DietPlans | undefined, target: DietTarget): DietPlan | null {
  if (!plans) return null;
  if (target.kind === 'default') return plans.default;
  if (target.kind === 'weekday') return plans.weekdays.find((p) => p.day === target.day) ?? null;
  return plans.dates.find((p) => p.date === target.date) ?? null;
}

export interface Food {
  id: string;
  name: string;
  aliases: string[];
  source: string;
  sourceCode: string | null;
  per100g: { kcal: number; protein: number; carbs: number; fat: number; fibre: number };
  servings: { unit: string; grams: number }[];
  defaultServing: string | null;
  needsReview: boolean;
  reviewReasons: string[];
  editedFields: string[];
}

export interface FoodInput {
  name: string;
  aliases: string[];
  per100g: Food['per100g'];
  servings: Food['servings'];
  defaultServing: string | null;
}

export interface UnknownFood {
  name: string;
  count: number;
  lastDate: string;
}
