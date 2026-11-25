import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { ExercisesRepository } from '../exercises/exercises.repository';
import { addDays, dateToString, dayOfWeekFor, parseDateString, todayDateString } from '../habits/date.util';
import { DayOfWeek } from '../habits/schemas/habit.schema';
import { DatedPlansRepository } from './dated-plans.repository';
import { DatedPlanResponseDto } from './dto/dated-plan-response.dto';
import { CloneDayResponseDto, PlannerDayResponseDto, PlannerEntryResponseDto } from './dto/planner-day-response.dto';
import { DatedPlanExerciseDto, DatedPlanSummaryDto, MakeRecurringResponseDto, MAX_DATED_PLAN_RANGE_DAYS } from './dto/set-dated-plan.dto';
import { cleanCardio, PlannerEntryUpdate } from './dto/update-planner-exercise.dto';
import { PlannerRepository } from './planner.repository';
import { PlannerEntry } from './schemas/planner-day.schema';

// "3 sets / 10 reps / — weight" — the add-exercise flow's fixed placeholder
// (docs/spec/spec.md#04), edited afterward via Story 05-03's inline edit.
const PLACEHOLDER_SETS = 3;
const PLACEHOLDER_REPS = 10;

@Injectable()
export class PlannerService {
  constructor(
    private readonly repository: PlannerRepository,
    private readonly exercisesRepository: ExercisesRepository,
    private readonly datedPlansRepository: DatedPlansRepository,
  ) {}

  async findByDay(day: DayOfWeek): Promise<PlannerDayResponseDto> {
    const plannerDay = await this.repository.findByDay(day);
    return PlannerDayResponseDto.from(day, await this.resolveEntries(plannerDay?.entries ?? []));
  }

  /**
   * Story 17-01 — the plan that applies to `date`: its one-time plan if it
   * has one (even an empty one: an explicit rest day), otherwise its
   * weekday's weekly plan. Throws 400 for an impossible date.
   */
  async findForDate(date: string): Promise<DatedPlanResponseDto> {
    const day = dayOfWeekFor(parseDateString(date));
    const datedPlan = await this.datedPlansRepository.findByDate(date);
    if (datedPlan) {
      return DatedPlanResponseDto.from(date, day, true, await this.resolveEntries(datedPlan.entries));
    }
    const weekly = await this.findByDay(day);
    return DatedPlanResponseDto.from(date, day, false, weekly.exercises);
  }

  /**
   * Story 17-01 — saves `exercises` as `date`'s whole one-time plan. Every
   * exercise must exist and be visible (hidden ones can't be newly planned,
   * same as `addExercise`); no exercise twice; no past dates.
   */
  async setDatedPlan(date: string, exercises: DatedPlanExerciseDto[]): Promise<DatedPlanResponseDto> {
    this.assertNotPast(date);

    const ids = exercises.map((e) => e.exerciseId);
    if (new Set(ids).size !== ids.length) {
      throw new BadRequestException('The same exercise appears more than once');
    }
    const found = await this.exercisesRepository.findByIds(ids.map((id) => new Types.ObjectId(id)));
    const foundIds = new Set(found.map((e) => e._id.toString()));
    const missing = ids.filter((id) => !foundIds.has(id));
    if (missing.length > 0) {
      throw new NotFoundException(`Exercise(s) not found: ${missing.join(', ')}`);
    }

    const now = new Date();
    const entries: PlannerEntry[] = exercises.map((e) => ({
      _id: new Types.ObjectId(),
      exerciseId: new Types.ObjectId(e.exerciseId),
      // Story 19-04 — a timed entry is 1 × minutes.
      sets: e.cardio ? 1 : e.sets,
      reps: e.cardio ? Math.round(e.cardio.minutes) : e.reps,
      weight: e.weight ?? null,
      addedAt: now,
      cardio: cleanCardio(e.cardio),
    }));
    await this.datedPlansRepository.replace(date, entries);
    return this.findForDate(date);
  }

  /** Story 17-01 — back to the weekday's plan. Idempotent; no past dates. */
  async deleteDatedPlan(date: string): Promise<void> {
    this.assertNotPast(date);
    await this.datedPlansRepository.deleteByDate(date);
  }

  /**
   * Story 17-05 — every date from `from` to `to` (inclusive, ≤ 93 days) with
   * the summary of the plan that applies to it — for the admin Calendar and
   * the coach skill. Counts stored entries, like the week strip.
   */
  async listRange(from: string, to: string): Promise<DatedPlanSummaryDto[]> {
    const fromDate = parseDateString(from);
    const toDate = parseDateString(to);
    if (toDate < fromDate) throw new BadRequestException('"to" must not be before "from"');

    const dates: string[] = [];
    for (let d = fromDate; d <= toDate; d = addDays(d, 1)) {
      dates.push(dateToString(d));
      if (dates.length > MAX_DATED_PLAN_RANGE_DAYS) {
        throw new BadRequestException(`Range may not exceed ${MAX_DATED_PLAN_RANGE_DAYS} days`);
      }
    }

    const [datedPlans, weeklyDays] = await Promise.all([
      this.datedPlansRepository.findByDates(dates),
      Promise.all(Object.values(DayOfWeek).map(async (day) => [day, await this.repository.findByDay(day)] as const)),
    ]);
    const datedCount = new Map(datedPlans.map((plan) => [plan.date, plan.entries.length]));
    const weeklyCount = new Map(weeklyDays.map(([day, doc]) => [day, doc?.entries.length ?? 0]));

    return dates.map((date) => {
      const day = dayOfWeekFor(parseDateString(date));
      const oneTimeCount = datedCount.get(date);
      return oneTimeCount !== undefined
        ? DatedPlanSummaryDto.from(date, day, true, oneTimeCount)
        : DatedPlanSummaryDto.from(date, day, false, weeklyCount.get(day) ?? 0);
    });
  }

  /**
   * Story 17-01 — for the week strip: whether each date is a rest day,
   * using the date's one-time plan when it has one, else its weekday's
   * plan. Counts stored entries (like Story 08-02 did), not resolved ones.
   */
  async restDaysFor(dates: string[]): Promise<Map<string, boolean>> {
    const [datedPlans, weeklyDays] = await Promise.all([
      this.datedPlansRepository.findByDates(dates),
      Promise.all(Object.values(DayOfWeek).map(async (day) => [day, await this.repository.findByDay(day)] as const)),
    ]);
    const datedCount = new Map(datedPlans.map((plan) => [plan.date, plan.entries.length]));
    const weeklyCount = new Map(weeklyDays.map(([day, doc]) => [day, doc?.entries.length ?? 0]));

    return new Map(
      dates.map((date) => {
        const count = datedCount.get(date) ?? weeklyCount.get(dayOfWeekFor(parseDateString(date))) ?? 0;
        return [date, count === 0];
      }),
    );
  }

  /**
   * Story 17-02 — adds one exercise (placeholder 3 × 10, no weight) to the
   * end of `date`'s plan. The first change to a date without a one-time
   * plan copies its weekday plan first (copy-on-first-write).
   */
  async addDatedExercise(date: string, exerciseId: string): Promise<PlannerEntryResponseDto> {
    this.assertNotPast(date);
    const exercise = await this.exercisesRepository.findById(exerciseId);
    if (!exercise) throw new NotFoundException(`Exercise ${exerciseId} not found`);

    const entries = await this.storedEntriesFor(date);
    if (entries.some((entry) => entry.exerciseId.toString() === exerciseId)) {
      throw new ConflictException(`Exercise ${exerciseId} is already in the plan for ${date}`);
    }

    const entry: PlannerEntry = {
      _id: new Types.ObjectId(),
      exerciseId: new Types.ObjectId(exerciseId),
      sets: PLACEHOLDER_SETS,
      reps: PLACEHOLDER_REPS,
      weight: null,
      addedAt: new Date(),
    };
    await this.ensureDatedPlan(date, entries);
    await this.datedPlansRepository.appendEntry(date, entry);
    return PlannerEntryResponseDto.from(entry, exercise);
  }

  /** Story 17-02 — inline sets/reps/weight edit of one entry on `date`. The
   * entry id may be a weekly entry's (copied with its id on first write). */
  async updateDatedExercise(date: string, entryId: string, updates: PlannerEntryUpdate): Promise<PlannerEntryResponseDto> {
    this.assertNotPast(date);
    const entries = await this.storedEntriesFor(date);
    this.findEntryOr404(entries, entryId, date);

    await this.ensureDatedPlan(date, entries);
    const plan = await this.datedPlansRepository.updateEntry(date, entryId, normaliseUpdate(updates));
    const updated = plan?.entries.find((entry) => entry._id.toString() === entryId);
    if (!updated) throw new NotFoundException(`Planner entry ${entryId} not found for ${date}`);
    return this.resolveEntry(updated);
  }

  async removeDatedExercise(date: string, entryId: string): Promise<void> {
    this.assertNotPast(date);
    const entries = await this.storedEntriesFor(date);
    this.findEntryOr404(entries, entryId, date);

    await this.ensureDatedPlan(date, entries);
    await this.datedPlansRepository.removeEntry(date, entryId);
  }

  /**
   * Story 17-02 (Epic 15's swap) — replaces one entry's exercise in place,
   * keeping its sets/reps/weight and position. DONE state is stored per
   * exercise, so the new exercise starts not done.
   */
  async swapDatedExercise(date: string, entryId: string, exerciseId: string): Promise<PlannerEntryResponseDto> {
    this.assertNotPast(date);
    const entries = await this.storedEntriesFor(date);
    const entry = this.findEntryOr404(entries, entryId, date);

    const exercise = await this.exercisesRepository.findById(exerciseId);
    if (!exercise) throw new NotFoundException(`Exercise ${exerciseId} not found`);
    if (entry.exerciseId.toString() === exerciseId) return PlannerEntryResponseDto.from(entry, exercise);
    if (entries.some((other) => other.exerciseId.toString() === exerciseId)) {
      throw new ConflictException(`Exercise ${exerciseId} is already in the plan for ${date}`);
    }

    await this.ensureDatedPlan(date, entries);
    const plan = await this.datedPlansRepository.setEntryExercise(date, entryId, exerciseId);
    const swapped = plan?.entries.find((e) => e._id.toString() === entryId);
    if (!swapped) throw new NotFoundException(`Planner entry ${entryId} not found for ${date}`);
    return PlannerEntryResponseDto.from(swapped, exercise);
  }

  /**
   * Story 17-02 — moves `from`'s one-time plan to `to` (replacing any
   * one-time plan there); `from` goes back to its weekday plan.
   */
  async moveDatedPlan(from: string, to: string): Promise<DatedPlanResponseDto> {
    this.assertNotPast(from);
    this.assertNotPast(to);
    if (from === to) throw new BadRequestException('Pick a different date to move the plan to');

    const source = await this.datedPlansRepository.findByDate(from);
    if (!source) throw new NotFoundException(`${from} has no one-time plan to move`);

    await this.datedPlansRepository.replace(to, source.entries);
    await this.datedPlansRepository.deleteByDate(from);
    return this.findForDate(to);
  }

  /**
   * Story 17-04 — copies `date`'s one-time plan into `day`'s weekly plan.
   * `replace` makes the weekday a copy; `add` appends, skipping exercises it
   * already has. Exercises hidden since they were planned are skipped in
   * both. The one-time plan stays on its date; past dates work (only read).
   */
  async makeRecurring(date: string, day: DayOfWeek, mode: 'replace' | 'add'): Promise<MakeRecurringResponseDto> {
    parseDateString(date);
    const source = await this.datedPlansRepository.findByDate(date);
    if (!source) throw new NotFoundException(`${date} has no one-time plan to make recurring`);

    const existing = mode === 'add' ? ((await this.repository.findByDay(day))?.entries ?? []) : [];
    const { copies } = await this.copiesToAppend(source.entries, existing);

    await this.repository.replaceEntries(day, [...existing, ...copies]);
    return MakeRecurringResponseDto.from(day, copies.length, source.entries.length - copies.length);
  }

  /**
   * Story 14-01 — append copies of `sourceDay`'s entries (sets, reps, weight;
   * new entry ids) to the end of `day`, skipping exercises already in `day`
   * and hidden ones. Nothing in `day` is removed or changed. Today's workout
   * reads the weekly plan live, so this shows up there at once — unless today
   * has its own one-time plan (17-01), which this never touches.
   */
  async cloneFrom(day: DayOfWeek, sourceDay: DayOfWeek): Promise<CloneDayResponseDto> {
    if (day === sourceDay) throw new BadRequestException('A day cannot be cloned into itself');
    const source = (await this.repository.findByDay(sourceDay))?.entries ?? [];
    const existing = (await this.repository.findByDay(day))?.entries ?? [];
    const { copies, skippedDuplicates, skippedHidden } = await this.copiesToAppend(source, existing);

    const entries = [...existing, ...copies];
    if (copies.length > 0) await this.repository.replaceEntries(day, entries);
    return CloneDayResponseDto.fromClone(day, await this.resolveEntries(entries), copies.length, skippedDuplicates, skippedHidden);
  }

  /** Fresh copies of `source`'s entries to append after `existing`: an
   * exercise already in `existing` is a duplicate, a hidden one is skipped.
   * Shared by 17-04's make-recurring and 14-01's clone. */
  private async copiesToAppend(
    source: PlannerEntry[],
    existing: PlannerEntry[],
  ): Promise<{ copies: PlannerEntry[]; skippedDuplicates: number; skippedHidden: number }> {
    const existingIds = new Set(existing.map((entry) => entry.exerciseId.toString()));
    const fresh = source.filter((entry) => !existingIds.has(entry.exerciseId.toString()));
    const visible = await this.exercisesRepository.findByIds(fresh.map((entry) => entry.exerciseId));
    const visibleIds = new Set(visible.map((exercise) => exercise._id.toString()));

    const now = new Date();
    const copies: PlannerEntry[] = fresh
      .filter((entry) => visibleIds.has(entry.exerciseId.toString()))
      .map((entry) => ({
        _id: new Types.ObjectId(),
        exerciseId: entry.exerciseId,
        sets: entry.sets,
        reps: entry.reps,
        weight: entry.weight,
        cardio: entry.cardio ?? null,
        addedAt: now,
      }));
    return { copies, skippedDuplicates: source.length - fresh.length, skippedHidden: fresh.length - copies.length };
  }

  /** The stored entries that apply to `date` — one-time if any, else the
   * weekday's — without resolving exercises. */
  private async storedEntriesFor(date: string): Promise<PlannerEntry[]> {
    const datedPlan = await this.datedPlansRepository.findByDate(date);
    if (datedPlan) return datedPlan.entries;
    const weekly = await this.repository.findByDay(dayOfWeekFor(parseDateString(date)));
    return weekly?.entries ?? [];
  }

  /** Copy-on-first-write: creates `date`'s one-time plan from `entries` (its
   * weekday plan, ids kept so the client's entry ids stay valid) if it has
   * none yet. */
  private async ensureDatedPlan(date: string, entries: PlannerEntry[]): Promise<void> {
    if (await this.datedPlansRepository.findByDate(date)) return;
    await this.datedPlansRepository.replace(
      date,
      entries.map((entry) => ({
        _id: entry._id,
        exerciseId: entry.exerciseId,
        sets: entry.sets,
        reps: entry.reps,
        weight: entry.weight,
        cardio: entry.cardio ?? null,
        addedAt: entry.addedAt,
      })),
    );
  }

  private findEntryOr404(entries: PlannerEntry[], entryId: string, date: string): PlannerEntry {
    const entry = Types.ObjectId.isValid(entryId) ? entries.find((e) => e._id.toString() === entryId) : undefined;
    if (!entry) throw new NotFoundException(`Planner entry ${entryId} not found for ${date}`);
    return entry;
  }

  private async resolveEntry(entry: PlannerEntry): Promise<PlannerEntryResponseDto> {
    const exercise = await this.exercisesRepository.findByIdIncludingHidden(entry.exerciseId.toString());
    if (!exercise) throw new NotFoundException(`Exercise ${entry.exerciseId.toString()} not found`);
    return PlannerEntryResponseDto.from(entry, exercise);
  }

  private assertNotPast(date: string): void {
    parseDateString(date);
    if (date < todayDateString()) {
      throw new BadRequestException(`Can't change the plan for a past date (${date})`);
    }
  }

  /** Resolves stored entries to name/photo, in order. Hidden exercises are
   * included: one hidden after being planned still shows as a normal card
   * (Story 13-04). An entry whose exercise was deleted outright is dropped
   * rather than surfaced as a broken card with no name/photo. */
  private async resolveEntries(entries: PlannerEntry[]): Promise<PlannerEntryResponseDto[]> {
    if (entries.length === 0) return [];
    const exercises = await this.exercisesRepository.findByIdsIncludingHidden(entries.map((entry) => entry.exerciseId));
    const exerciseById = new Map(exercises.map((exercise) => [exercise._id.toString(), exercise]));

    return entries
      .map((entry) => {
        const exercise = exerciseById.get(entry.exerciseId.toString());
        return exercise ? PlannerEntryResponseDto.from(entry, exercise) : null;
      })
      .filter((dto): dto is PlannerEntryResponseDto => dto !== null);
  }

  /**
   * Story 05-02 — append-at-end with placeholder values; `409` if the
   * exercise is already in that day's plan (Criterion 3/6). Not a single
   * atomic Mongo op — this check-then-write two-step mirrors every other
   * module's repository split in this codebase (no distributed locking
   * used anywhere), and a same-instant duplicate race is not a realistic
   * concern for this single-user app.
   */
  async addExercise(day: DayOfWeek, exerciseId: string): Promise<PlannerEntryResponseDto> {
    const exercise = await this.exercisesRepository.findById(exerciseId);
    if (!exercise) throw new NotFoundException(`Exercise ${exerciseId} not found`);

    const existingDay = await this.repository.findByDay(day);
    const alreadyPlanned = existingDay?.entries.some((entry) => entry.exerciseId.toString() === exerciseId) ?? false;
    if (alreadyPlanned) {
      throw new ConflictException(`Exercise ${exerciseId} is already in ${day}'s plan`);
    }

    // `_id` generated here (not left to Mongoose's own auto-assignment) so
    // the immediate 201 response can carry the real, final entry id without
    // a follow-up read — `appendEntry` pushes this exact object as-is.
    const entry: PlannerEntry = {
      _id: new Types.ObjectId(),
      exerciseId: new Types.ObjectId(exerciseId),
      sets: PLACEHOLDER_SETS,
      reps: PLACEHOLDER_REPS,
      weight: null,
      addedAt: new Date(),
    };
    await this.repository.appendEntry(day, entry);

    return PlannerEntryResponseDto.from(entry, exercise);
  }

  /**
   * Story 05-03 — `404` if the day or that specific entry doesn't exist
   * (a malformed `entryId` is treated the same as unknown, matching
   * `ExercisesRepository.findById`'s established "unknown id and
   * malformed id are the same 404 path" convention).
   */
  async updateExercise(day: DayOfWeek, entryId: string, updates: PlannerEntryUpdate): Promise<PlannerEntryResponseDto> {
    if (!Types.ObjectId.isValid(entryId)) {
      throw new NotFoundException(`Planner entry ${entryId} not found`);
    }

    const plannerDay = await this.repository.updateEntry(day, entryId, normaliseUpdate(updates));
    const updatedEntry = plannerDay?.entries.find((entry) => entry._id.toString() === entryId);
    if (!updatedEntry) {
      throw new NotFoundException(`Planner entry ${entryId} not found for ${day}`);
    }

    const exercise = await this.exercisesRepository.findByIdIncludingHidden(updatedEntry.exerciseId.toString());
    if (!exercise) throw new NotFoundException(`Exercise ${updatedEntry.exerciseId.toString()} not found`);

    return PlannerEntryResponseDto.from(updatedEntry, exercise);
  }

  /**
   * Story 05-04 — 404 for an unknown/malformed entry or a day mismatch,
   * matching `updateExercise`'s convention. Deleting never blocks a future
   * re-add (Criterion 3) for free: `addExercise`'s duplicate check only
   * ever looks at the day's *current* entries.
   */
  async removeExercise(day: DayOfWeek, entryId: string): Promise<void> {
    if (!Types.ObjectId.isValid(entryId)) {
      throw new NotFoundException(`Planner entry ${entryId} not found`);
    }

    const updated = await this.repository.removeEntry(day, entryId);
    if (!updated) throw new NotFoundException(`Planner entry ${entryId} not found for ${day}`);
  }
}

/** Story 19-04 — a timed entry is stored as 1 × minutes; `cardio: null` turns it back into sets. */
function normaliseUpdate(updates: PlannerEntryUpdate): PlannerEntryUpdate {
  if (updates.cardio === undefined) return updates;
  const cardio = cleanCardio(updates.cardio);
  if (!cardio) return { ...updates, cardio: null };
  return { ...updates, cardio, sets: 1, reps: Math.round(cardio.minutes) };
}
