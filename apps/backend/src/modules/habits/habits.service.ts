import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { addDays, dateToString, dayOfWeekFor, parseDateString, startOfDay, todayDateString } from './date.util';
import { HabitHistoryDay } from './dto/habit-history.dto';
import { CreateHabitDto, UpdateHabitDto } from './dto/create-habit.dto';
import { HabitResponseDto } from './dto/habit-response.dto';
import { HabitCompletionsRepository } from './habit-completions.repository';
import { HabitStreakService } from './habit-streak.service';
import { HabitsRepository } from './habits.repository';
import { CompletionStatus } from './schemas/habit-completion.schema';
import { Habit, HabitDocument, HabitGroup, HabitRepeat } from './schemas/habit.schema';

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
      date: dto.repeat === HabitRepeat.Once ? this.validOneTimeDate(dto.date) : undefined,
      timeOfDay: dto.timeOfDay,
      remindersEnabled: dto.remindersEnabled ?? false,
      remindBeforeMinutes: dto.remindBeforeMinutes ?? 10,
      note: cleanNote(dto.note),
      group: dto.group ?? HabitGroup.Daily,
      healthLink: dto.healthLink ? { metric: dto.healthLink.metric, target: dto.healthLink.target } : null,
    };
    const habit = await this.repository.create(data);
    return this.toResponseDto(habit);
  }

  /**
   * The Habits list. Story 17-03 (changed 2026-11-18): a one-time habit
   * leaves the list once it's ticked off or its date has passed — its
   * record stays (`GET /habits/:id`, completions, the day's due list).
   * It can only be ticked off on its own date, so only today's done ids
   * are needed.
   */
  async findAll(): Promise<HabitResponseDto[]> {
    const today = todayDateString();
    const [habits, doneToday] = await Promise.all([this.repository.findAll(), this.completionsRepository.findDoneHabitIds(today)]);
    const listed = habits.filter(
      (habit) => habit.repeat !== HabitRepeat.Once || (habit.date !== undefined && habit.date >= today && !doneToday.has(habit._id.toString())),
    );
    return Promise.all(listed.map((habit) => this.toResponseDto(habit)));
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
      ...(dto.note !== undefined && { note: cleanNote(dto.note) }),
      ...(dto.group !== undefined && { group: dto.group }),
      ...(dto.healthLink !== undefined && {
        healthLink: dto.healthLink ? { metric: dto.healthLink.metric, target: dto.healthLink.target } : null,
      }),
    };
    // `selectedDays` is the one field always explicitly assigned (even to
    // `undefined`) — resolved against whichever `repeat` this update ends
    // up with (the incoming one, or the existing one if not being
    // changed), so switching to/staying Daily always clears it and
    // switching to/staying Specific Days always keeps a real value. See
    // the repository's `update()` for why this drives an actual `$unset`.
    const resolvedRepeat = dto.repeat ?? existing.repeat;
    data.selectedDays = resolvedRepeat === HabitRepeat.SpecificDays ? (dto.selectedDays ?? existing.selectedDays) : undefined;
    // Story 17-03 — a new or changed date must be today or later; keeping a
    // one-time habit's existing (possibly past) date is fine, including when
    // the iPhone form resends it unchanged with every other field.
    if (resolvedRepeat === HabitRepeat.Once) {
      const keepsExistingDate =
        existing.repeat === HabitRepeat.Once && (dto.date === undefined || dto.date === existing.date);
      data.date = keepsExistingDate ? existing.date : this.validOneTimeDate(dto.date);
    } else {
      data.date = undefined;
    }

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
   */
  async findDue(dateStr: string): Promise<HabitResponseDto[]> {
    const date = parseDateString(dateStr);
    const dayOfWeek = dayOfWeekFor(date);
    const [habits, doneHabitIds] = await Promise.all([
      this.repository.findDueOn(dayOfWeek, dateStr),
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

  /**
   * Story 19-02 — the last `days` days ending today, oldest first: `done`,
   * `missed` (due, past, not done — whether or not the sweep wrote a row),
   * `pending` (due today, not done yet) or `not_due` (not scheduled that
   * day, or before the habit existed).
   */
  async history(id: string, days: number): Promise<HabitHistoryDay[]> {
    const habit = await this.repository.findById(id);
    if (!habit) throw new NotFoundException(`Habit ${id} not found`);
    const entries = await this.completionsRepository.findAllForHabit(id);
    const done = new Set(entries.filter((e) => e.status === CompletionStatus.Done).map((e) => e.date));
    const today = startOfDay(new Date());
    const created = startOfDay(habit.createdAt ?? today);
    const out: HabitHistoryDay[] = [];
    for (let offset = days - 1; offset >= 0; offset--) {
      const day = addDays(today, -offset);
      const date = dateToString(day);
      if (done.has(date)) {
        out.push({ date, status: 'done' });
        continue;
      }
      const due =
        day >= created &&
        (habit.repeat === HabitRepeat.Daily ||
          (habit.repeat === HabitRepeat.SpecificDays && (habit.selectedDays ?? []).includes(dayOfWeekFor(day))) ||
          (habit.repeat === HabitRepeat.Once && habit.date === date));
      out.push({ date, status: !due ? 'not_due' : offset === 0 ? 'pending' : 'missed' });
    }
    return out;
  }

  /** Story 17-03 — a one-time habit's date: required, a real calendar
   * date, today or later. */
  private validOneTimeDate(date: string | undefined): string {
    if (!date) throw new BadRequestException('A one-time habit needs a date');
    parseDateString(date);
    if (date < todayDateString()) throw new BadRequestException(`A one-time habit can't be scheduled in the past (${date})`);
    return date;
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

/** Story 19-01 — trimmed; empty means no note. */
function cleanNote(note: string | null | undefined): string | null {
  const trimmed = note?.trim();
  return trimmed ? trimmed : null;
}
