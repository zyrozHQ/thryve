// Response shapes of the Thryve API, as the iPhone app's Models/*.swift
// decode them. Field names match the backend's JSON exactly.

export type DayOfWeek = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
export const DAYS: DayOfWeek[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

export interface Profile {
  id: string;
  currentWeightKg: number;
  goalWeightKg: number;
  heightCm: number;
  bodyFatPercent: number;
  name?: string | null;
  avatarUrl?: string | null;
}

export interface PhysicalBaseline {
  currentWeightKg: number;
  goalWeightKg: number;
  heightCm: number;
  bodyFatPercent: number;
}

export interface Exercise {
  id: string;
  name: string;
  imageUrl?: string | null;
  videoUrl?: string | null;
  equipments: string[];
  bodyParts: string[];
  exerciseType: string;
  targetMuscles?: string[] | null;
  synergistMuscles?: string[] | null;
  sortPriority: number;
  instructions?: string[] | null;
  tips?: string[] | null;
  overview?: string | null;
}

export type HabitIcon = 'waterDrop' | 'flame' | 'dumbbell' | 'meditation' | 'book' | 'pill';
export type HabitRepeat = 'daily' | 'specificDays' | 'once';
export type HabitGroup = 'daily' | 'supplements' | 'health' | 'other';

export interface Habit {
  id: string;
  name: string;
  icon: HabitIcon;
  repeat: HabitRepeat;
  selectedDays?: DayOfWeek[];
  date?: string;
  timeOfDay: string;
  remindersEnabled: boolean;
  remindBeforeMinutes: number;
  note?: string | null;
  group?: HabitGroup;
  healthLink?: { metric: 'steps'; target: number };
  streak: number;
  isDone?: boolean;
}

export interface HabitRequest {
  name: string;
  icon: HabitIcon;
  repeat: HabitRepeat;
  selectedDays?: DayOfWeek[];
  date?: string;
  timeOfDay: string;
  remindersEnabled: boolean;
  remindBeforeMinutes: number;
  note?: string | null;
  group?: HabitGroup;
}

export interface PlannerExercise {
  id: string;
  exerciseId: string;
  name: string;
  imageUrl?: string | null;
  sets: number;
  reps: number;
  weight?: number | null;
  kind?: 'sets' | 'timed';
  summary?: string;
}

export interface PlannerDay {
  day: DayOfWeek;
  exercises: PlannerExercise[];
}

export interface DatedPlan {
  date: string;
  day: DayOfWeek;
  isOneTime: boolean;
  exercises: PlannerExercise[];
}

export interface CloneDayResult {
  day: DayOfWeek;
  exercises: PlannerExercise[];
  copied: number;
  skippedDuplicates: number;
  skippedHidden: number;
}

export interface MakeRecurringResult {
  day: DayOfWeek;
  copied: number;
  skipped: number;
}

export interface TodayWorkoutExercise {
  id: string;
  exerciseId: string;
  name: string;
  imageUrl?: string | null;
  sets: number;
  reps: number;
  weight?: number | null;
  isDone: boolean;
  /** Story 20-01 — `open`, `done` or `skipped`; older backends omit it. */
  status?: WorkoutExerciseStatus;
  skipReason?: string | null;
  kind?: 'sets' | 'timed';
  summary?: string;
}

export type WorkoutExerciseStatus = 'open' | 'done' | 'skipped';

export interface TodayWorkoutSession {
  day: DayOfWeek;
  isRestDay: boolean;
  exercises: TodayWorkoutExercise[];
  selfieUrl?: string | null;
  isOneTime?: boolean;
}

export interface WorkoutCompletionSummary {
  exerciseCount: number;
  skippedCount?: number;
  selfieUrl?: string | null;
}

export interface WorkoutSessionSummary {
  id: string;
  name: string;
  category: string;
  date: string;
  time: string;
  exerciseCount: number;
}

export interface WorkoutSessionDetail extends WorkoutSessionSummary {
  selfieUrl?: string | null;
  /** Story 20-01 — that day's skipped exercises with their reasons. */
  skippedCount?: number;
  skipped?: { exerciseId: string; name: string; reason: string }[];
}

export interface WorkoutDaySummary {
  date: string;
  isRestDay: boolean;
  isLogged: boolean;
}

export interface UploadUrl {
  uploadUrl: string;
  key: string;
}

export interface WeightLog {
  date: string;
  weightKg: number;
  waistCm?: number;
}

export interface GoalCheckpoint {
  date: string;
  targetKg: number;
}

export interface WeightGoal {
  startDate: string;
  startWeightKg: number;
  targetDate: string;
  targetWeightKg: number;
  weighInDay: DayOfWeek;
  checkpoints: GoalCheckpoint[];
  progress: {
    latestWeighIn: { date: string; weightKg: number } | null;
    checkpoint: GoalCheckpoint | null;
    onTrack: boolean | null;
    behindKg: number | null;
    daysLeft: number;
  };
}

// Diet (Epic 18)
export interface MealOption {
  label: string;
  description: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface PlanMeal {
  id: string;
  time: string;
  name: string;
  options: MealOption[];
  prepNote?: string | null;
}

export interface MacroTotals {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface Nutrients extends MacroTotals {
  fibre: number;
}

export type FoodMatchStatus = 'matched' | 'unknown';

export interface FoodItemInput {
  food: string;
  amount: number;
  unit?: string | null;
}

export interface CalculatedItem {
  input: FoodItemInput;
  status: FoodMatchStatus | string;
  reason?: string | null;
  foodName?: string | null;
  unit?: string | null;
  grams?: number | null;
  nutrients?: Nutrients | null;
}

export interface CalculateResult {
  items: CalculatedItem[];
  totals: Nutrients;
}

export interface LoggedItem {
  food: string;
  amount: number;
  unit?: string | null;
  status: FoodMatchStatus | string;
  foodName?: string | null;
  grams?: number | null;
  nutrients?: Nutrients | null;
}

export interface MealLog {
  mealId: string;
  mealName: string;
  mealTime: string;
  kind: 'as_planned' | 'items';
  optionLabel?: string | null;
  items: LoggedItem[];
  rawText?: string | null;
  totals: MacroTotals;
}

export interface ExtraLog {
  id: string;
  items: LoggedItem[];
  rawText?: string | null;
  totals: MacroTotals;
}

export interface PrepNote {
  time: string;
  mealName: string;
  prepNote: string;
}

export type DietDaySource = 'default' | 'weekday' | 'date' | 'none';

export interface DietDay {
  date: string;
  day: string;
  source: DietDaySource;
  meals: PlanMeal[];
  plannedTotals: MacroTotals;
  nextDayPrep: PrepNote[];
  logs: MealLog[];
  extras: ExtraLog[];
  actualTotals: MacroTotals;
  loggedMealCount: number;
}

export interface FoodSummary {
  id: string;
  name: string;
  servings: { unit: string; grams: number }[];
  defaultServing?: string | null;
}
