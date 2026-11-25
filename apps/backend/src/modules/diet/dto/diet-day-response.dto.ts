import { DietPlanDocument, MealOption, PlanMeal } from '../schemas/diet-plan.schema';

export interface MealOptionView {
  label: string;
  description: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface PlanMealView {
  id: string;
  time: string;
  name: string;
  options: MealOptionView[];
  prepNote: string | null;
}

export interface MacroTotals {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

export type DietDaySource = 'default' | 'weekday' | 'date' | 'none';

/** Story 18-05 — a typed item with its numbers worked out on read. */
export interface LoggedItemView {
  food: string;
  amount: number;
  unit?: string;
  status: 'matched' | 'unknown';
  reason?: 'food' | 'unit';
  foodName?: string;
  grams?: number;
  nutrients?: MacroTotals & { fibre: number };
}

export interface MealLogView {
  mealId: string;
  mealName: string;
  mealTime: string;
  kind: 'as_planned' | 'items';
  optionLabel: string | null;
  items: LoggedItemView[];
  rawText: string | null;
  totals: MacroTotals;
}

export interface ExtraLogView {
  id: string;
  items: LoggedItemView[];
  rawText: string | null;
  totals: MacroTotals;
}

/** Story 18-02 — one date's effective diet plan; 18-05 adds what was eaten. */
export interface DietDayView {
  date: string;
  day: string;
  source: DietDaySource;
  meals: PlanMealView[];
  plannedTotals: MacroTotals;
  nextDayPrep: { time: string; mealName: string; prepNote: string }[];
  logs: MealLogView[];
  extras: ExtraLogView[];
  actualTotals: MacroTotals;
  loggedMealCount: number;
}

export interface DietDaySummaryView {
  date: string;
  day: string;
  source: DietDaySource;
  mealCount: number;
  plannedTotals: MacroTotals;
}

export interface DietPlanView {
  kind: string;
  key: string;
  day?: string;
  date?: string;
  meals: PlanMealView[];
}

export function optionView(o: MealOption): MealOptionView {
  return { label: o.label, description: o.description, kcal: o.kcal, protein: o.protein, carbs: o.carbs, fat: o.fat };
}

export function mealView(m: PlanMeal): PlanMealView {
  return { id: m._id.toString(), time: m.time, name: m.name, options: (m.options ?? []).map(optionView), prepNote: m.prepNote ?? null };
}

/** Meals sorted by time ("HH:mm" sorts as text). */
export function sortedMeals(meals: PlanMeal[]): PlanMealView[] {
  return [...meals].sort((a, b) => a.time.localeCompare(b.time)).map(mealView);
}

export function planView(doc: DietPlanDocument): DietPlanView {
  const view: DietPlanView = { kind: doc.kind, key: doc.key, meals: sortedMeals(doc.meals) };
  if (doc.kind === 'weekday') view.day = doc.key;
  if (doc.kind === 'date') view.date = doc.key;
  return view;
}
