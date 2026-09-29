import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ApiPaginationMeta } from '@shared-types';
import { ObjectStorageService } from '../../core/storage/object-storage.service';
import { addDays, dateToString, dayOfWeekFor, parseDateString, todayDateString } from '../habits/date.util';
import { DayOfWeek } from '../habits/schemas/habit.schema';
import { PlannerRepository } from '../planner/planner.repository';
import { PlannerService } from '../planner/planner.service';
import { CompletionSummaryResponseDto } from './dto/completion-summary-response.dto';
import { ListWorkoutSessionsQueryDto } from './dto/list-workout-sessions-query.dto';
import { SelfieResponseDto } from './dto/selfie-response.dto';
import { SelfieUploadUrlResponseDto } from './dto/selfie-upload-url-response.dto';
import { TodayWorkoutExerciseResponseDto, TodayWorkoutSessionResponseDto } from './dto/today-workout-session-response.dto';
import { WorkoutDaySummaryResponseDto } from './dto/workout-day-summary-response.dto';
import { WorkoutSessionDetailResponseDto } from './dto/workout-session-detail-response.dto';
import { WorkoutSessionSummaryResponseDto } from './dto/workout-session-summary-response.dto';
import { workoutNameFor } from './workout-session-name.util';
import { WorkoutSessionsRepository } from './workout-sessions.repository';

// Story 08-02's own defensive cap — the client only ever asks for its own
// one-week strip (7 days), so anything past a month is pathological, not a
// real usage this endpoint needs to support.
const MAX_WEEK_SUMMARY_DAYS = 31;

// Story 06-04's own validation call — a phone photo comfortably fits well
// under this; it exists to reject something pathological, not to pinch
// real selfies. Enforced post-hoc (Criterion "validate size before upload"
// becomes "before it's attached to the session") since a plain presigned
// PUT URL, unlike a presigned POST policy, can't cap size up front.
const MAX_SELFIE_BYTES = 10 * 1024 * 1024;

@Injectable()
export class WorkoutSessionsService {
  constructor(
    private readonly repository: WorkoutSessionsRepository,
    private readonly plannerService: PlannerService,
    private readonly plannerRepository: PlannerRepository,
    private readonly storage: ObjectStorageService,
  ) {}

  async getToday(): Promise<TodayWorkoutSessionResponseDto> {
    return this.getDay(todayDateString());
  }

  /**
   * Story 08-03 — any calendar day's workout: that weekday's Planner
   * entries merged with that date's own done state and selfie. The Planner
   * is a per-weekday template, so a past date shows the *current* plan for
   * its weekday (an accepted limitation — see `docs/spec/spec.md#08-03`).
   * Throws 400 for an impossible date.
   */
  async getDay(date: string): Promise<TodayWorkoutSessionResponseDto> {
    const day = dayOfWeekFor(parseDateString(date));
    const [plannerDay, session] = await Promise.all([
      this.plannerService.findByDay(day),
      this.repository.findByDate(date),
    ]);
    const doneIds = new Set(session?.doneExerciseIds ?? []);

    const exercises = plannerDay.exercises.map((entry) =>
      TodayWorkoutExerciseResponseDto.fromEntry(entry, doneIds.has(entry.exerciseId)),
    );

    return TodayWorkoutSessionResponseDto.from(day, exercises, await this.signedSelfieUrl(session?.selfieKey ?? null));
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
    return CompletionSummaryResponseDto.from(plannerDay.exercises.length, await this.signedSelfieUrl(updated.selfieKey));
  }

  /** Story 06-04, step 1 of the presigned-URL flow — mints a fresh R2 object
   * key and a short-lived PUT URL the client uploads directly to. */
  async createSelfieUploadUrl(contentType: string): Promise<SelfieUploadUrlResponseDto> {
    const { key, uploadUrl } = await this.storage.createUploadUrl('selfies', contentType);
    return SelfieUploadUrlResponseDto.from(uploadUrl, key);
  }

  /**
   * Story 06-04, step 2 — the client calls this only after its direct PUT
   * to R2 succeeds, but that claim is never trusted on its own: `HeadObject`
   * (via `confirmUpload`) proves the object actually landed before anything
   * is attached to today's session. Criterion 4: the document's pointer is
   * swapped atomically first, and only then is the *previous* object
   * deleted from storage — a failure there orphans one object rather than
   * losing the live reference to it.
   */
  async confirmTodaysSelfie(key: string): Promise<SelfieResponseDto> {
    let confirmed: { size: number };
    try {
      confirmed = await this.storage.confirmUpload(key);
    } catch {
      throw new NotFoundException(`No uploaded object found for key ${key}`);
    }

    if (confirmed.size > MAX_SELFIE_BYTES) {
      await this.storage.delete(key);
      throw new BadRequestException(`Uploaded file exceeds the ${MAX_SELFIE_BYTES}-byte limit`);
    }

    const { previousKey } = await this.repository.setSelfie(todayDateString(), key);
    if (previousKey) {
      await this.storage.delete(previousKey);
    }
    return SelfieResponseDto.from(await this.storage.createDownloadUrl(key));
  }

  /** The bucket is private — every read gets a fresh signed selfie URL. */
  private async signedSelfieUrl(key: string | null): Promise<string | null> {
    return key ? this.storage.createDownloadUrl(key) : null;
  }

  /**
   * Story 07-01 — search matches each session's own *derived* name (there's
   * no stored name field to query), so it's applied in-app after the date-
   * range fetch, before pagination — see `WorkoutSessionsRepository
   * .findManyCompleted`'s doc comment for why that's fine at this app's scale.
   */
  async findMany(query: ListWorkoutSessionsQueryDto): Promise<{ items: WorkoutSessionSummaryResponseDto[]; pagination: ApiPaginationMeta }> {
    if (query.from) parseDateString(query.from);
    if (query.to) parseDateString(query.to);

    const docs = await this.repository.findManyCompleted(query.from, query.to);
    const withDay = docs.map((doc) => ({ doc, day: dayOfWeekFor(parseDateString(doc.date)) }));

    const search = query.search?.toLowerCase();
    const filtered = search ? withDay.filter(({ day }) => workoutNameFor(day).toLowerCase().includes(search)) : withDay;

    const total = filtered.length;
    const start = (query.page - 1) * query.limit;
    const page = filtered.slice(start, start + query.limit);

    return {
      items: page.map(({ doc, day }) => WorkoutSessionSummaryResponseDto.from(doc, day)),
      pagination: {
        totalItems: total,
        itemsPerPage: query.limit,
        totalPages: Math.ceil(total / query.limit),
        currentPage: query.page,
      },
    };
  }

  /** Story 07-02 — the Ledger row's own detail view. */
  async findSessionDetail(id: string): Promise<WorkoutSessionDetailResponseDto> {
    const doc = await this.repository.findCompletedById(id);
    if (!doc) throw new NotFoundException(`Workout session ${id} not found`);
    return WorkoutSessionDetailResponseDto.from(doc, dayOfWeekFor(parseDateString(doc.date)), await this.signedSelfieUrl(doc.selfieKey));
  }

  /**
   * Story 08-02 — the Dashboard's Weekly Calendar Strip. A day is a rest
   * day purely from the Planner (no exercises scheduled for that
   * *weekday*, independent of the specific date) — `isLogged` is the one
   * thing that's genuinely per-date (a completed `WorkoutSession` for that
   * exact day). A day that's scheduled but not yet completed (today, a
   * future day this week, or a past day the user simply didn't finish)
   * reports `isRestDay: false, isLogged: false` — there's no third icon in
   * the design for that state, so the client renders it as neither a rest
   * day nor a logged one, never fabricating a status this endpoint can't
   * actually back up either way.
   */
  async getWeekSummary(from: string, to: string): Promise<WorkoutDaySummaryResponseDto[]> {
    const fromDate = parseDateString(from);
    const toDate = parseDateString(to);
    if (toDate < fromDate) {
      throw new BadRequestException('"to" must not be before "from"');
    }

    const dates: string[] = [];
    for (let d = fromDate; d <= toDate; d = addDays(d, 1)) {
      dates.push(dateToString(d));
      if (dates.length > MAX_WEEK_SUMMARY_DAYS) {
        throw new BadRequestException(`Range may not exceed ${MAX_WEEK_SUMMARY_DAYS} days`);
      }
    }

    const [plannerDaysByWeekday, loggedDates] = await Promise.all([
      Promise.all(Object.values(DayOfWeek).map(async (day) => [day, await this.plannerRepository.findByDay(day)] as const)),
      this.repository.findLoggedDates(dates),
    ]);
    const isRestDayByWeekday = new Map(plannerDaysByWeekday.map(([day, doc]) => [day, (doc?.entries.length ?? 0) === 0]));

    return dates.map((date) => {
      const weekday = dayOfWeekFor(parseDateString(date));
      return WorkoutDaySummaryResponseDto.from(date, isRestDayByWeekday.get(weekday) ?? true, loggedDates.has(date));
    });
  }
}
