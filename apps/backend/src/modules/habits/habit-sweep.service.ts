import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { addDays, dateToString, parseDateString, startOfDay } from './date.util';
import { HabitCompletionsRepository } from './habit-completions.repository';
import { HabitsRepository } from './habits.repository';
import { DayOfWeek } from './schemas/habit.schema';
import { SweepStateRepository } from './sweep-state.repository';

const SWEEP_STATE_KEY = 'habits';
/** A first-ever (or very long-idle) catch-up never sweeps further back. */
const MAX_CATCH_UP_DAYS = 90;

// `Date.prototype.getDay()`'s 0-indexed-from-Sunday order — mirrors
// `HabitsService`'s own copy (see that file's comment on why it's not
// shared/exported for one small lookup table).
const JS_DAY_TO_DAY_OF_WEEK: readonly DayOfWeek[] = [
  DayOfWeek.Sun,
  DayOfWeek.Mon,
  DayOfWeek.Tue,
  DayOfWeek.Wed,
  DayOfWeek.Thu,
  DayOfWeek.Fri,
  DayOfWeek.Sat,
];

/**
 * The end-of-day sweep — `docs/spec/spec.md#07`, Flow D: for every habit
 * due on the day that just ended, write a `Missed` entry if it has no
 * entry at all yet (i.e. was never checked off). Resolves the open
 * question flagged in spec steps 06/07 ("local-device-midnight vs. server
 * timezone") in favor of server-local midnight — this is a single-user
 * app with one backend instance, so there's no per-user timezone to
 * reconcile against.
 */
@Injectable()
export class HabitSweepService {
  private readonly logger = new Logger(HabitSweepService.name);

  constructor(
    private readonly habitsRepository: HabitsRepository,
    private readonly completionsRepository: HabitCompletionsRepository,
    private readonly sweepStateRepository: SweepStateRepository,
  ) {}

  /** Fires only if the server is awake at midnight — on Render's free plan
   * it usually isn't, which is why `catchUp` exists (and the app's splash
   * screen calls it). Catching up here too means a night it does fire also
   * fills any older gaps. */
  @Cron('0 0 * * *') // midnight, server-local time
  async handleEndOfDaySweep(): Promise<void> {
    await this.catchUp();
  }

  /**
   * Sweeps every day from the one after the last sweep through yesterday —
   * never today, which isn't over. A first-ever run starts at the oldest
   * habit's creation day. Bounded to `MAX_CATCH_UP_DAYS`. Safe to call any
   * number of times: `markMissedForHabits` never overwrites an existing
   * entry, and the recorded progress makes a repeat call a no-op.
   * Returns the swept days ("YYYY-MM-DD"), oldest first.
   */
  async catchUp(now: Date = new Date()): Promise<string[]> {
    const yesterday = addDays(startOfDay(now), -1);
    const lastSwept = await this.sweepStateRepository.getLastSweptDate(SWEEP_STATE_KEY);

    let start: Date;
    if (lastSwept) {
      start = addDays(parseDateString(lastSwept), 1);
    } else {
      const earliest = await this.habitsRepository.findEarliestCreatedAt();
      if (!earliest) return [];
      start = startOfDay(earliest);
    }
    const oldestAllowed = addDays(yesterday, -(MAX_CATCH_UP_DAYS - 1));
    if (start.getTime() < oldestAllowed.getTime()) start = oldestAllowed;

    const swept: string[] = [];
    for (let day = start; day.getTime() <= yesterday.getTime(); day = addDays(day, 1)) {
      swept.push(await this.sweepDay(day));
    }
    if (swept.length > 0) {
      await this.sweepStateRepository.setLastSweptDate(SWEEP_STATE_KEY, swept[swept.length - 1]);
      this.logger.log(`Catch-up sweep: ${swept.length} day(s), ${swept[0]} → ${swept[swept.length - 1]}`);
    }
    return swept;
  }

  /**
   * `referenceDate` defaults to now but is overridable — this is what
   * lets tests exercise the sweep deterministically for a specific day
   * rather than depending on real wall-clock time or manipulating the
   * system clock.
   */
  async runSweep(referenceDate: Date = new Date()): Promise<void> {
    await this.sweepDay(addDays(startOfDay(referenceDate), -1));
  }

  /** Marks `day`'s unchecked due habits `Missed` — only habits that already
   * existed by the end of that day. Returns the day as "YYYY-MM-DD". */
  private async sweepDay(day: Date): Promise<string> {
    const dateStr = dateToString(day);
    const dayOfWeek = JS_DAY_TO_DAY_OF_WEEK[day.getDay()];

    const dueHabits = await this.habitsRepository.findDueOn(dayOfWeek, dateStr, addDays(day, 1));
    const habitIds = dueHabits.map((habit) => habit._id.toString());
    await this.completionsRepository.markMissedForHabits(habitIds, dateStr);

    this.logger.log(`End-of-day sweep for ${dateStr}: checked ${habitIds.length} due habit(s)`);
    return dateStr;
  }
}
