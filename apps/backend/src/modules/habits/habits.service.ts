import { Injectable } from '@nestjs/common';
import { CreateHabitDto } from './dto/create-habit.dto';
import { HabitResponseDto } from './dto/habit-response.dto';
import { HabitsRepository } from './habits.repository';
import { Habit, HabitRepeat } from './schemas/habit.schema';

@Injectable()
export class HabitsService {
  constructor(private readonly repository: HabitsRepository) {}

  async create(dto: CreateHabitDto): Promise<HabitResponseDto> {
    const data: Partial<Habit> = {
      name: dto.name,
      icon: dto.icon,
      repeat: dto.repeat,
      // A Daily habit needs "no further input" (spec step 07, Flow A.2) —
      // drop any stray `selectedDays` the client sent rather than persist
      // dead data for a repeat mode that doesn't use it.
      selectedDays: dto.repeat === HabitRepeat.SpecificDays ? dto.selectedDays : undefined,
      timeOfDay: dto.timeOfDay,
      remindersEnabled: dto.remindersEnabled ?? false,
      remindBeforeMinutes: dto.remindBeforeMinutes ?? 10,
    };
    const habit = await this.repository.create(data);
    return HabitResponseDto.from(habit);
  }

  async findAll(): Promise<HabitResponseDto[]> {
    const habits = await this.repository.findAll();
    return habits.map(HabitResponseDto.from);
  }
}
