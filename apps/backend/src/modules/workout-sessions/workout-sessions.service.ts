import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { dayOfWeekFor, todayDateString } from '../habits/date.util';
import { PlannerService } from '../planner/planner.service';
import { CompletionSummaryResponseDto } from './dto/completion-summary-response.dto';
import { TodayWorkoutExerciseResponseDto, TodayWorkoutSessionResponseDto } from './dto/today-workout-session-response.dto';
import { WorkoutSessionsRepository } from './workout-sessions.repository';

@Injectable()
export class WorkoutSessionsService {
  constructor(
    private readonly repository: WorkoutSessionsRepository,
    private readonly plannerService: PlannerService,
  ) {}

  async getToday(): Promise<TodayWorkoutSessionResponseDto> {
    const day = dayOfWeekFor(new Date());
    const [plannerDay, session] = await Promise.all([
      this.plannerService.findByDay(day),
      this.repository.findByDate(todayDateString()),
    ]);
    const doneIds = new Set(session?.doneExerciseIds ?? []);

    const exercises = plannerDay.exercises.map((entry) =>
      TodayWorkoutExerciseResponseDto.fromEntry(entry, doneIds.has(entry.exerciseId)),
    );

    return TodayWorkoutSessionResponseDto.from(day, exercises);
  }

  /**
   * Story 06-02 — idempotent (setting the same `isDone` twice is a no-op
   * the second time) and always scoped to the literal current date: there
   * is no `:date` param anywhere in this path, so a previous day's session
   * can never be written to through this endpoint at all — Criterion 4
   * (locked once the day rolls over) falls out of that structurally, not
   * from an explicit boundary check.
   */
  async setExerciseDone(exerciseId: string, isDone: boolean): Promise<TodayWorkoutExerciseResponseDto> {
    const day = dayOfWeekFor(new Date());
    const plannerDay = await this.plannerService.findByDay(day);
    const entry = plannerDay.exercises.find((e) => e.exerciseId === exerciseId);
    if (!entry) throw new NotFoundException(`Exercise ${exerciseId} is not in today's plan`);

    await this.repository.setExerciseDone(todayDateString(), exerciseId, isDone);
    return TodayWorkoutExerciseResponseDto.fromEntry(entry, isDone);
  }

  /**
   * Story 06-05, Criterion 1/2 — re-checked fresh against the database on
   * every call, never trusting client-reported done-state, so un-marking
   * an exercise after a previous completion genuinely re-blocks a repeat
   * completion (409) until everything's DONE again. Criterion 5:
   * `WorkoutSessionsRepository.markCompleted` updates the same per-date
   * document in place — never a duplicate Ledger entry.
   */
  async completeToday(): Promise<CompletionSummaryResponseDto> {
    const day = dayOfWeekFor(new Date());
    const plannerDay = await this.plannerService.findByDay(day);
    if (plannerDay.exercises.length === 0) {
      throw new BadRequestException('Nothing is planned for today');
    }

    const session = await this.repository.findByDate(todayDateString());
    const doneIds = new Set(session?.doneExerciseIds ?? []);
    const allDone = plannerDay.exercises.every((entry) => doneIds.has(entry.exerciseId));
    if (!allDone) {
      throw new ConflictException('Not every exercise is marked done yet');
    }

    const updated = await this.repository.markCompleted(todayDateString());
    return CompletionSummaryResponseDto.from(plannerDay.exercises.length, updated.selfieUrl);
  }
}
