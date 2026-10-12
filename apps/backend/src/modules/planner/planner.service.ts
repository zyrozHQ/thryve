import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { ExercisesRepository } from '../exercises/exercises.repository';
import { DayOfWeek } from '../habits/schemas/habit.schema';
import { PlannerDayResponseDto, PlannerEntryResponseDto } from './dto/planner-day-response.dto';
import { PlannerEntryUpdate } from './dto/update-planner-exercise.dto';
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
  ) {}

  async findByDay(day: DayOfWeek): Promise<PlannerDayResponseDto> {
    const plannerDay = await this.repository.findByDay(day);
    if (!plannerDay || plannerDay.entries.length === 0) {
      return PlannerDayResponseDto.from(day, []);
    }

    // Hidden exercises included: one hidden after being planned still shows
    // as a normal card (Story 13-04). Adding one is blocked in addExercise.
    const exercises = await this.exercisesRepository.findByIdsIncludingHidden(
      plannerDay.entries.map((entry) => entry.exerciseId),
    );
    const exerciseById = new Map(exercises.map((exercise) => [exercise._id.toString(), exercise]));

    const resolved = plannerDay.entries
      .map((entry) => {
        const exercise = exerciseById.get(entry.exerciseId.toString());
        // The referenced exercise was deleted after being added to the plan
        // — drop the entry rather than surface a broken card with no
        // name/photo (not one of this story's Acceptance Criteria, but the
        // safer default until a dedicated behavior is specified).
        return exercise ? PlannerEntryResponseDto.from(entry, exercise) : null;
      })
      .filter((dto): dto is PlannerEntryResponseDto => dto !== null);

    return PlannerDayResponseDto.from(day, resolved);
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

    const plannerDay = await this.repository.updateEntry(day, entryId, updates);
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
