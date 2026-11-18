/** Mirrors the backend's planner DTOs (`/planner/:day`). */
export const DAYS = [
  { key: 'mon', label: 'Monday' },
  { key: 'tue', label: 'Tuesday' },
  { key: 'wed', label: 'Wednesday' },
  { key: 'thu', label: 'Thursday' },
  { key: 'fri', label: 'Friday' },
  { key: 'sat', label: 'Saturday' },
  { key: 'sun', label: 'Sunday' },
] as const;

export type DayKey = (typeof DAYS)[number]['key'];

export interface PlannerEntry {
  id: string;
  exerciseId: string;
  name: string;
  imageUrl?: string;
  sets: number;
  reps: number;
  weight: number | null;
}

export interface PlannerDay {
  day: DayKey;
  exercises: PlannerEntry[];
}

export interface PlannerEntryUpdate {
  sets?: number;
  reps?: number;
  weight?: number;
}

/** Story 17-05 — what a planner editor edits: a weekday's weekly plan, or
 * one calendar date's plan (`/planner/dates/:date`, Epic 17). */
export type PlanTarget = { kind: 'day'; day: DayKey } | { kind: 'date'; date: string };

export function targetPath(target: PlanTarget): string {
  return target.kind === 'day' ? `/planner/${target.day}` : `/planner/dates/${target.date}`;
}

export function targetKey(target: PlanTarget): string[] {
  return target.kind === 'day' ? ['planner', target.day] : ['planner', 'date', target.date];
}

/** `GET /planner/dates/:date` — the plan that applies to a date. */
export interface DatedPlan {
  date: string;
  day: DayKey;
  isOneTime: boolean;
  exercises: PlannerEntry[];
}

/** `GET /planner/dates?from=&to=` — one row per date. */
export interface DatedPlanSummary {
  date: string;
  day: DayKey;
  isOneTime: boolean;
  exerciseCount: number;
}
