import { addDays, dateToString, startOfDay } from './date.util';
import { CompletionStatus } from './schemas/habit-completion.schema';
import { DayOfWeek, HabitRepeat } from './schemas/habit.schema';

// `Date.prototype.getDay()`'s 0-indexed-from-Sunday order — mirrors
// `HabitsService`'s own copy (kept local rather than shared/exported to
// avoid a cross-file coupling for one small lookup table).
const JS_DAY_TO_DAY_OF_WEEK: readonly DayOfWeek[] = [
  DayOfWeek.Sun,
  DayOfWeek.Mon,
  DayOfWeek.Tue,
  DayOfWeek.Wed,
  DayOfWeek.Thu,
  DayOfWeek.Fri,
  DayOfWeek.Sat,
];

export interface StreakInput {
  repeat: HabitRepeat;
  selectedDays?: DayOfWeek[];
  createdAt: Date;
}

export interface StreakEntry {
  date: string;
  status: CompletionStatus;
}

/**
 * `docs/spec/spec.md#07`, Flow F — Story 04-03's core calculation.
 *
 * A Daily habit has one streak (Criterion 5); a Specific Days habit tracks
 * each selected weekday's streak independently and the displayed number is
 * the minimum of those (Criteria 3-4 — "the minimum of the active per-day
 * streaks" is the assistant's own call per spec step 07, not an explicit
 * product decision, flagged there for revisit).
 *
 * Never recomputes past days from the habit's *current* config beyond
 * which weekdays count at all — the actual done/missed state for any past
 * date always comes from `entries`, which are themselves never rewritten
 * after the fact (Criterion 2).
 */
export function computeStreak(habit: StreakInput, entries: StreakEntry[], today: Date): number {
  const entriesByDate = new Map(entries.map((entry) => [entry.date, entry.status]));

  if (habit.repeat === HabitRepeat.Daily) {
    return computeConsecutiveStreak(entriesByDate, today, habit.createdAt, () => true);
  }

  const selectedDays = habit.selectedDays ?? [];
  if (selectedDays.length === 0) return 0;

  const perDayStreaks = selectedDays.map((day) =>
    computeConsecutiveStreak(entriesByDate, today, habit.createdAt, (date) => JS_DAY_TO_DAY_OF_WEEK[date.getDay()] === day),
  );
  return Math.min(...perDayStreaks);
}

/**
 * Walks backward one calendar day at a time from `today`, counting only
 * days `matchesSchedule` selects, stopping at the first one that isn't
 * `Done` — except `today` itself, which is exempt: not yet being done
 * isn't a miss (the sweep hasn't run for it), so it's skipped rather than
 * treated as streak-breaking. Never looks earlier than `createdAt`'s
 * calendar day — a habit has no history before it existed.
 */
function computeConsecutiveStreak(
  entriesByDate: Map<string, CompletionStatus>,
  today: Date,
  createdAt: Date,
  matchesSchedule: (date: Date) => boolean,
): number {
  const todayStr = dateToString(today);
  const boundary = startOfDay(createdAt);
  let streak = 0;
  let cursor = startOfDay(today);

  while (cursor.getTime() >= boundary.getTime()) {
    if (matchesSchedule(cursor)) {
      const dateStr = dateToString(cursor);
      const status = entriesByDate.get(dateStr);
      if (status === CompletionStatus.Done) {
        streak++;
      } else if (dateStr !== todayStr) {
        break;
      }
      // else: today, not yet done — skip without breaking.
    }
    cursor = addDays(cursor, -1);
  }

  return streak;
}
