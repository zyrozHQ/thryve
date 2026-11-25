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
  /** Story 19-04 — timed cardio entries. */
  kind?: 'sets' | 'timed';
  cardio?: Cardio;
  summary?: string;
}

/** Story 19-04 — a timed cardio entry. */
export interface Cardio {
  minutes: number;
  speedKmh?: number;
  inclinePct?: number;
  zone?: string;
  intervals?: { rounds: number; workMinutes: number; workNote?: string; restMinutes: number; restNote?: string };
}

export interface PlannerDay {
  day: DayKey;
  exercises: PlannerEntry[];
}

export interface PlannerEntryUpdate {
  sets?: number;
  reps?: number;
  weight?: number;
  /** Story 19-04 — `null` turns a timed entry back into sets. */
  cardio?: Cardio | null;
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

/** Story 14-01 — `POST /planner/:day/clone-from/:sourceDay`. */
export interface CloneResult extends PlannerDay {
  copied: number;
  skippedDuplicates: number;
  skippedHidden: number;
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const was = (n: number) => (n === 1 ? 'was' : 'were');

/** Story 14-01 — the result line shown after a clone (docs/spec/spec.md#14-01). */
export function cloneResultMessage(
  result: CloneResult,
  sourceLabel: string,
  targetLabel: string,
): string {
  const { copied, skippedDuplicates: dups, skippedHidden: hidden } = result;
  if (copied === 0 && hidden === 0) {
    return dups > 0
      ? `Nothing to copy — ${targetLabel} already has all of ${sourceLabel}'s exercises.`
      : `Nothing to copy — ${sourceLabel} has no exercises.`;
  }
  const parts = [
    copied > 0
      ? `Copied ${plural(copied, 'exercise')} from ${sourceLabel}`
      : `Nothing to copy from ${sourceLabel}`,
  ];
  if (dups > 0) parts.push(`${dups} already in ${targetLabel} ${was(dups)} skipped`);
  if (hidden > 0) parts.push(`${plural(hidden, 'hidden exercise')} ${was(hidden)} skipped`);
  return parts.join(' · ');
}
