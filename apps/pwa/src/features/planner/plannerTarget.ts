import { datedPlanApi, plannerApi } from '@/core/api/endpoints';
import { DAYS, type DayOfWeek } from '@/core/api/types';
import { DAY_INFO, parseYmd, shortLabel } from '@/core/dates';

/** Where the Library adds an exercise when opened from a planner: a weekday's
 * weekly plan, or a date's plan (optionally swapping one of its entries).
 * Carried in the URL as `?target=weekday:mon` / `?target=date:2026-11-26&swap=<entryId>`. */
export type PlannerTarget = { kind: 'weekday'; day: DayOfWeek } | { kind: 'date'; date: string; swap?: string };

export function parseTarget(params: URLSearchParams): PlannerTarget | null {
  const raw = params.get('target');
  if (!raw) return null;
  const [kind, value] = raw.split(':');
  if (kind === 'weekday' && DAYS.includes(value as DayOfWeek)) return { kind: 'weekday', day: value as DayOfWeek };
  if (kind === 'date' && parseYmd(value)) return { kind: 'date', date: value, swap: params.get('swap') ?? undefined };
  return null;
}

export function targetQuery(target: PlannerTarget): string {
  const params = new URLSearchParams({ target: target.kind === 'weekday' ? `weekday:${target.day}` : `date:${target.date}` });
  if (target.kind === 'date' && target.swap) params.set('swap', target.swap);
  return params.toString();
}

/** "MONDAY" / "THU 26 NOV" — used in "ADD TO …'S PLAN". */
export function targetLabel(target: PlannerTarget): string {
  if (target.kind === 'weekday') return DAY_INFO[target.day].full;
  const date = parseYmd(target.date);
  return date ? shortLabel(date).toUpperCase() : target.date;
}

export function targetReturnPath(target: PlannerTarget): string {
  return target.kind === 'weekday' ? `/progress/planner?day=${target.day}` : `/plan/${target.date}`;
}

export function targetQueryKey(target: PlannerTarget): unknown[] {
  return target.kind === 'weekday' ? ['planner', target.day] : ['dated-plan', target.date];
}

export async function targetExerciseIds(target: PlannerTarget): Promise<string[]> {
  const plan = target.kind === 'weekday' ? await plannerApi.day(target.day) : await datedPlanApi.get(target.date);
  return plan.exercises.map((e) => e.exerciseId);
}

export async function addToTarget(target: PlannerTarget, exerciseId: string): Promise<void> {
  if (target.kind === 'weekday') await plannerApi.add(target.day, exerciseId);
  else if (target.swap) await datedPlanApi.swap(target.date, target.swap, exerciseId);
  else await datedPlanApi.add(target.date, exerciseId);
}
