import { BadRequestException } from '@nestjs/common';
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

/**
 * Parses "YYYY-MM-DD" as a local-time `Date` — deliberately NOT `new
 * Date(dateStr)`, which parses as UTC midnight and can report the wrong
 * calendar day in any non-UTC zone once `.getDay()`/`.getDate()` read it
 * back (the inverse of `dateToString`'s own reasoning). Round-trip-checks
 * the result since `Date`'s constructor silently rolls over an invalid day
 * (e.g. Feb 30 → Mar 2) rather than erroring. Extracted from
 * `HabitsService.findDue` since a second caller (`WorkoutSessionsService`,
 * Story 07-01's Ledger date-range filter) now needs the exact same
 * parse-and-validate logic.
 */
export function parseDateString(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    throw new BadRequestException(`${dateStr} is not a valid calendar date`);
  }
  return date;
}

/** Formats `date`'s local-time hour:minute as 24-hour "HH:mm" — paired with
 * `dateToString` for a DTO that needs to show a wall-clock time alongside a
 * calendar date (e.g. the Workout Ledger row's completed-at time, Story
 * 07-01) without introducing ISO8601 `Date` decoding on the iOS side (see
 * `CompletionSummaryResponseDto`'s doc comment for why that's avoided). */
export function formatTime(date: Date): string {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}
