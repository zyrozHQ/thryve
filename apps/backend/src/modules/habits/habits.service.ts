import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateHabitDto, UpdateHabitDto } from './dto/create-habit.dto';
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

  async findById(id: string): Promise<HabitResponseDto> {
    const habit = await this.repository.findById(id);
    if (!habit) throw new NotFoundException(`Habit ${id} not found`);
    return HabitResponseDto.from(habit);
  }

  async update(id: string, dto: UpdateHabitDto): Promise<HabitResponseDto> {
    const existing = await this.repository.findById(id);
    if (!existing) throw new NotFoundException(`Habit ${id} not found`);

    // A field absent from `dto` (PartialType makes every field optional)
    // means "leave it alone" — only assign fields the request actually sent.
    const data: Partial<Habit> = {
      ...(dto.name !== undefined && { name: dto.name }),
      ...(dto.icon !== undefined && { icon: dto.icon }),
      ...(dto.repeat !== undefined && { repeat: dto.repeat }),
      ...(dto.timeOfDay !== undefined && { timeOfDay: dto.timeOfDay }),
      ...(dto.remindersEnabled !== undefined && { remindersEnabled: dto.remindersEnabled }),
      ...(dto.remindBeforeMinutes !== undefined && { remindBeforeMinutes: dto.remindBeforeMinutes }),
    };
    // `selectedDays` is the one field always explicitly assigned (even to
    // `undefined`) — resolved against whichever `repeat` this update ends
    // up with (the incoming one, or the existing one if not being
    // changed), so switching to/staying Daily always clears it and
    // switching to/staying Specific Days always keeps a real value. See
    // the repository's `update()` for why this drives an actual `$unset`.
    const resolvedRepeat = dto.repeat ?? existing.repeat;
    data.selectedDays = resolvedRepeat === HabitRepeat.SpecificDays ? (dto.selectedDays ?? existing.selectedDays) : undefined;

    const updated = await this.repository.update(id, data);
    if (!updated) throw new NotFoundException(`Habit ${id} not found`);
    return HabitResponseDto.from(updated);
  }

  async remove(id: string): Promise<void> {
    const deleted = await this.repository.delete(id);
    if (!deleted) throw new NotFoundException(`Habit ${id} not found`);
  }
}
