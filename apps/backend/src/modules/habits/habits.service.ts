import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateHabitDto, UpdateHabitDto } from './dto/create-habit.dto';
import { HabitResponseDto } from './dto/habit-response.dto';
import { HabitCompletionsRepository } from './habit-completions.repository';
import { HabitStreakService } from './habit-streak.service';
import { HabitsRepository } from './habits.repository';
import { DayOfWeek, Habit, HabitDocument, HabitRepeat } from './schemas/habit.schema';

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

@Injectable()
export class HabitsService {
  constructor(
    private readonly repository: HabitsRepository,
    private readonly completionsRepository: HabitCompletionsRepository,
    private readonly streakService: HabitStreakService,
  ) {}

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
    return this.toResponseDto(habit);
  }

  async findAll(): Promise<HabitResponseDto[]> {
    const habits = await this.repository.findAll();
    return Promise.all(habits.map((habit) => this.toResponseDto(habit)));
  }

  async findById(id: string): Promise<HabitResponseDto> {
    const habit = await this.repository.findById(id);
    if (!habit) throw new NotFoundException(`Habit ${id} not found`);
    return this.toResponseDto(habit);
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
    return this.toResponseDto(updated);
  }

  async remove(id: string): Promise<void> {
    const deleted = await this.repository.delete(id);
    if (!deleted) throw new NotFoundException(`Habit ${id} not found`);
    // Cascade-delete — Story 03-03's Backend Task called this out but
    // couldn't do it yet; this collection now exists (Story 04-02).
    await this.completionsRepository.deleteAllForHabit(id);
  }

  /**
   * Story 04-01: every habit due on `dateStr` — Daily habits always,
   * Specific Days habits only when `dateStr`'s weekday is one of their
   * `selectedDays`. Computed fresh from each habit's config on every call
   * (spec step 07, Flow B.1) — never pre-materialized or cached.
   *
   * Deliberately does NOT use `new Date('YYYY-MM-DD')` — that string form
   * parses as UTC midnight, so `.getDay()` (which reads the server's local
   * time zone) can report the *previous* day in any negative-UTC-offset
   * zone. Splitting the string and constructing via `new Date(y, m, d)`
   * builds a local-time date for the calendar day the caller actually
   * meant, independent of server time zone.
   */
  async findDue(dateStr: string): Promise<HabitResponseDto[]> {
    const parts = dateStr.split('-').map(Number);
    const [year, month, day] = parts;
    const date = new Date(year, month - 1, day);
    // `Date`'s constructor silently rolls over an invalid day (e.g. Feb 30
    // → Mar 2) rather than erroring — round-trip-check it so a malformed
    // date is a real 400, not a silently-wrong due-list.
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
      throw new BadRequestException(`${dateStr} is not a valid calendar date`);
    }

    const dayOfWeek = JS_DAY_TO_DAY_OF_WEEK[date.getDay()];
    const [habits, doneHabitIds] = await Promise.all([
      this.repository.findDueOn(dayOfWeek),
      this.completionsRepository.findDoneHabitIds(dateStr),
    ]);
    return Promise.all(
      habits.map(async (habit) => {
        const dto = await this.toResponseDto(habit, date);
        dto.isDone = doneHabitIds.has(habit._id.toString());
        return dto;
      }),
    );
  }

  /** Story 04-03: every `HabitResponseDto` gets its real streak, computed
   * as of `asOf` (defaults to now — `findDue` passes the *requested* date
   * instead, so a habit's streak reads correctly as of that date too, not
   * always today's). */
  private async toResponseDto(habit: HabitDocument, asOf?: Date): Promise<HabitResponseDto> {
    const streak = await this.streakService.computeStreakFor(habit, asOf);
    return HabitResponseDto.from(habit, streak);
  }
}
