import { computeStreak } from './habit-streak.calculator';
import { CompletionStatus } from './schemas/habit-completion.schema';
import { DayOfWeek, HabitRepeat } from './schemas/habit.schema';

// Thu 2026-09-10, Fri 09-11, Sat 09-12, Sun 09-13, Mon 09-14, Tue 09-15
// (Tue 2026-09-15 is "today" throughout — matches this session's real date,
// verified independently, not just asserted here).
const TODAY = new Date(2026, 8, 15); // Tuesday

function entries(pairs: Array<[string, CompletionStatus]>) {
  return pairs.map(([date, status]) => ({ date, status }));
}

describe('computeStreak', () => {
  describe('Daily habits (Criterion 5)', () => {
    it('counts consecutive done days ending yesterday when today is not yet done', () => {
      const streak = computeStreak(
        { repeat: HabitRepeat.Daily, selectedDays: undefined, createdAt: new Date(2026, 8, 1) },
        entries([
          ['2026-09-14', CompletionStatus.Done],
          ['2026-09-13', CompletionStatus.Done],
          ['2026-09-12', CompletionStatus.Done],
        ]),
        TODAY,
      );
      expect(streak).toBe(3);
    });

    it('includes today once it is marked done', () => {
      const streak = computeStreak(
        { repeat: HabitRepeat.Daily, selectedDays: undefined, createdAt: new Date(2026, 8, 1) },
        entries([
          ['2026-09-15', CompletionStatus.Done],
          ['2026-09-14', CompletionStatus.Done],
        ]),
        TODAY,
      );
      expect(streak).toBe(2);
    });

    it('a missed day stops the streak at that point, not counting anything further back', () => {
      const streak = computeStreak(
        { repeat: HabitRepeat.Daily, selectedDays: undefined, createdAt: new Date(2026, 8, 1) },
        entries([
          ['2026-09-14', CompletionStatus.Done],
          ['2026-09-13', CompletionStatus.Missed],
          ['2026-09-12', CompletionStatus.Done],
          ['2026-09-11', CompletionStatus.Done],
        ]),
        TODAY,
      );
      expect(streak).toBe(1); // only 09-14 counts; 09-13 breaks it
    });

    it('a day with no entry at all (a genuine gap) also breaks the streak', () => {
      const streak = computeStreak(
        { repeat: HabitRepeat.Daily, selectedDays: undefined, createdAt: new Date(2026, 8, 1) },
        entries([
          ['2026-09-14', CompletionStatus.Done],
          // 2026-09-13 has no entry at all
          ['2026-09-12', CompletionStatus.Done],
        ]),
        TODAY,
      );
      expect(streak).toBe(1);
    });

    it('is 0 for a habit with no completions and today not done', () => {
      const streak = computeStreak(
        { repeat: HabitRepeat.Daily, selectedDays: undefined, createdAt: new Date(2026, 8, 1) },
        entries([]),
        TODAY,
      );
      expect(streak).toBe(0);
    });

    it('never counts a day before the habit was created (no fabricated pre-history)', () => {
      // Habit created today — a suspicious pre-existing "done" entry from
      // before creation (shouldn't happen in practice) must not extend the streak.
      const streak = computeStreak(
        { repeat: HabitRepeat.Daily, selectedDays: undefined, createdAt: TODAY },
        entries([
          ['2026-09-15', CompletionStatus.Done],
          ['2026-09-14', CompletionStatus.Done],
        ]),
        TODAY,
      );
      expect(streak).toBe(1);
    });
  });

  describe('Specific Days habits (Criteria 3-4)', () => {
    it('tracks each selected day independently — a miss on one day does not affect another', () => {
      const streak = computeStreak(
        {
          repeat: HabitRepeat.SpecificDays,
          selectedDays: [DayOfWeek.Mon, DayOfWeek.Wed, DayOfWeek.Fri],
          createdAt: new Date(2026, 7, 1),
        },
        entries([
          ['2026-09-14', CompletionStatus.Done], // Mon — this week
          ['2026-09-11', CompletionStatus.Done], // Fri — last week
          ['2026-09-09', CompletionStatus.Missed], // Wed — last week, a miss
          ['2026-09-07', CompletionStatus.Done], // Mon — last week
          ['2026-09-04', CompletionStatus.Done], // Fri — 2 weeks ago
          ['2026-09-02', CompletionStatus.Done], // Wed — 2 weeks ago
        ]),
        TODAY, // Tuesday — none of mon/wed/fri, so "today" isn't itself relevant here
      );
      // Monday streak = 2 (09-14, 09-07), Friday streak = 2 (09-11, 09-04),
      // Wednesday streak = 0 (09-09 was a miss, breaking it immediately) —
      // displayed streak is the minimum: 0.
      expect(streak).toBe(0);
    });

    it('the displayed streak is the minimum of the active per-day streaks', () => {
      const streak = computeStreak(
        {
          repeat: HabitRepeat.SpecificDays,
          selectedDays: [DayOfWeek.Mon, DayOfWeek.Fri],
          createdAt: new Date(2026, 7, 1),
        },
        entries([
          ['2026-09-14', CompletionStatus.Done], // Mon this week
          ['2026-09-07', CompletionStatus.Done], // Mon last week
          ['2026-08-31', CompletionStatus.Done], // Mon 2 weeks ago
          ['2026-09-11', CompletionStatus.Done], // Fri last week (only 1 — no Fri this week yet)
        ]),
        TODAY, // Tuesday
      );
      // Monday streak = 3, Friday streak = 1 → minimum = 1.
      expect(streak).toBe(1);
    });

    it('includes today in its own weekday streak once marked done', () => {
      const monday = new Date(2026, 8, 14); // a Monday
      const streak = computeStreak(
        { repeat: HabitRepeat.SpecificDays, selectedDays: [DayOfWeek.Mon], createdAt: new Date(2026, 7, 1) },
        entries([
          ['2026-09-14', CompletionStatus.Done],
          ['2026-09-07', CompletionStatus.Done],
        ]),
        monday,
      );
      expect(streak).toBe(2);
    });

    it('is 0 when there are no selected days (defensive — should not happen in practice)', () => {
      const streak = computeStreak(
        { repeat: HabitRepeat.SpecificDays, selectedDays: [], createdAt: new Date(2026, 7, 1) },
        entries([]),
        TODAY,
      );
      expect(streak).toBe(0);
    });
  });
});
