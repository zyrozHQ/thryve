import { DayOfWeek } from './schemas/habit.schema';

/**
 * Formats `date` as "YYYY-MM-DD" using its own local-time components —
 * deliberately NOT `date.toISOString().slice(0, 10)`, which reads UTC and
 * can report the wrong calendar day in any non-UTC zone. This is the one
 * shared formatter behind every "YYYY-MM-DD" string this module produces
 * (`todayDateString`, the end-of-day sweep, streak calculation) — matches
 * the local-time philosophy in `HabitsService.findDue`'s date *parsing*.
 */
export function dateToString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function todayDateString(): string {
  return dateToString(new Date());
}

/** Truncates to local midnight — for comparing two `Date`s by calendar day
 * only, ignoring time-of-day. */
export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** Local-calendar-day arithmetic — never crosses a DST boundary
 * incorrectly the way naively adding `86400000` ms could. */
export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

// `Date.prototype.getDay()`'s 0-indexed-from-Sunday order.
const JS_DAY_TO_DAY_OF_WEEK: readonly DayOfWeek[] = [
  DayOfWeek.Sun,
  DayOfWeek.Mon,
  DayOfWeek.Tue,
  DayOfWeek.Wed,
  DayOfWeek.Thu,
  DayOfWeek.Fri,
  DayOfWeek.Sat,
];

/** `date`'s local-calendar weekday — shared by `HabitsService.findDue` and
 * `WorkoutSessionsService` (Story 06-01), both of which need "today's
 * weekday" in the same local-time-safe sense as every other date helper
 * here. */
export function dayOfWeekFor(date: Date): DayOfWeek {
  return JS_DAY_TO_DAY_OF_WEEK[date.getDay()];
}
