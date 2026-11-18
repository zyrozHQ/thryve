import { Injectable } from '@nestjs/common';
import { computeStreak } from './habit-streak.calculator';
import { HabitCompletionsRepository } from './habit-completions.repository';
import { HabitDocument, HabitRepeat } from './schemas/habit.schema';

/**
 * Thin DI wrapper around the pure `computeStreak` calculator — fetches a
 * habit's completion history and calls through. Kept separate from
 * `HabitsService` so `HabitResponseDto.from()`'s callers (`findAll`,
 * `findById`, `findDue`, `update`) can all get a real streak the same way.
 */
@Injectable()
export class HabitStreakService {
  constructor(private readonly completionsRepository: HabitCompletionsRepository) {}

  async computeStreakFor(habit: HabitDocument, today: Date = new Date()): Promise<number> {
    // Story 17-03 — a one-time habit has no streak.
    if (habit.repeat === HabitRepeat.Once) return 0;
    const entries = await this.completionsRepository.findAllForHabit(habit._id.toString());
    return computeStreak(
      { repeat: habit.repeat, selectedDays: habit.selectedDays, createdAt: habit.createdAt },
      entries,
      today,
    );
  }
}
