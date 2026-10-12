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
