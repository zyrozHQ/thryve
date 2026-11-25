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

/** Story 18-02 — one date's effective diet plan. */
export interface DietDayView {
  date: string;
  day: string;
  source: DietDaySource;
  meals: PlanMealView[];
  plannedTotals: MacroTotals;
  nextDayPrep: { time: string; mealName: string; prepNote: string }[];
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
