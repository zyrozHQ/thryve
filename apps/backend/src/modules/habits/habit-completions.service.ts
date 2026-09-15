import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { todayDateString } from './date.util';
import { HabitCompletionsRepository } from './habit-completions.repository';
import { HabitsRepository } from './habits.repository';

@Injectable()
export class HabitCompletionsService {
  constructor(
    private readonly habitsRepository: HabitsRepository,
    private readonly completionsRepository: HabitCompletionsRepository,
  ) {}

  // MARK: Criterion 1
  async markDone(habitId: string, date: string): Promise<void> {
    await this.assertHabitExistsAndDateIsToday(habitId, date);
    await this.completionsRepository.markDone(habitId, date);
  }

  // MARK: Criterion 2
  async unmark(habitId: string, date: string): Promise<void> {
    await this.assertHabitExistsAndDateIsToday(habitId, date);
    await this.completionsRepository.unmark(habitId, date);
  }

  /**
   * Criterion 4: only today's date can be toggled through this pair of
   * endpoints — past-date immutability is enforced here, not just assumed
   * elsewhere. A malformed date string also fails this same equality
   * check (it'll never equal `todayDateString()`'s well-formed output),
   * so there's no separate format validation needed.
   */
  private async assertHabitExistsAndDateIsToday(habitId: string, date: string): Promise<void> {
    const habit = await this.habitsRepository.findById(habitId);
    if (!habit) throw new NotFoundException(`Habit ${habitId} not found`);
    if (date !== todayDateString()) {
      throw new BadRequestException('Habit completions can only be toggled for today');
    }
  }
}
