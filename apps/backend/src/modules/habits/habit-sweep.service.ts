import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { addDays, dateToString, startOfDay } from './date.util';
import { HabitCompletionsRepository } from './habit-completions.repository';
import { HabitsRepository } from './habits.repository';
import { DayOfWeek } from './schemas/habit.schema';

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
  ) {}

  @Cron('0 0 * * *') // midnight, server-local time
  async handleEndOfDaySweep(): Promise<void> {
    await this.runSweep();
  }

  /**
   * `referenceDate` defaults to now but is overridable — this is what
   * lets tests exercise the sweep deterministically for a specific day
   * rather than depending on real wall-clock time or manipulating the
   * system clock.
   */
  async runSweep(referenceDate: Date = new Date()): Promise<void> {
    const dayThatEnded = addDays(startOfDay(referenceDate), -1);
    const dateStr = dateToString(dayThatEnded);
    const dayOfWeek = JS_DAY_TO_DAY_OF_WEEK[dayThatEnded.getDay()];

    const dueHabits = await this.habitsRepository.findDueOn(dayOfWeek);
    const habitIds = dueHabits.map((habit) => habit._id.toString());
    await this.completionsRepository.markMissedForHabits(habitIds, dateStr);

    this.logger.log(`End-of-day sweep for ${dateStr}: checked ${habitIds.length} due habit(s)`);
  }
}
