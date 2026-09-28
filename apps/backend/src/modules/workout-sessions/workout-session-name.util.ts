import { DayOfWeek } from '../habits/schemas/habit.schema';

const WEEKDAY_FULL_NAMES: Record<DayOfWeek, string> = {
  [DayOfWeek.Sun]: 'Sunday',
  [DayOfWeek.Mon]: 'Monday',
  [DayOfWeek.Tue]: 'Tuesday',
  [DayOfWeek.Wed]: 'Wednesday',
  [DayOfWeek.Thu]: 'Thursday',
  [DayOfWeek.Fri]: 'Friday',
  [DayOfWeek.Sat]: 'Saturday',
};

/**
 * Story 07-01 — the Ledger row's "workout name" (`docs/spec/idea.md`'s
 * "HEAVY PUSH DAY" mockup text) has no real per-day-name concept anywhere
 * in this app, the same gap Story 06-01 hit for the Dashboard's Current
 * Workout card (flagged there for product sign-off, still open). Rather
 * than repeat that story's fully generic "TODAY'S WORKOUT" placeholder
 * here too, this derives a name from the session's own real calendar date
 * — genuine data, not invented mockup flavor text, even though it's still
 * not the bespoke per-workout name the original mockup implied.
 */
export function workoutNameFor(day: DayOfWeek): string {
  return `${WEEKDAY_FULL_NAMES[day]} Workout`;
}
