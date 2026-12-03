import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { PaginatedResponse } from '../../core/interceptors/paginated-response';
import { CompletionSummaryResponseDto } from './dto/completion-summary-response.dto';
import { ConfirmSelfieUploadDto } from './dto/confirm-selfie-upload.dto';
import { CreateSelfieUploadUrlDto } from './dto/create-selfie-upload-url.dto';
import { ListWorkoutSessionsQueryDto } from './dto/list-workout-sessions-query.dto';
import { SelfieResponseDto } from './dto/selfie-response.dto';
import { SelfieUploadUrlResponseDto } from './dto/selfie-upload-url-response.dto';
import { TodayWorkoutExerciseResponseDto, TodayWorkoutSessionResponseDto } from './dto/today-workout-session-response.dto';
import { WorkoutDayParamDto } from './dto/workout-day-param.dto';
import { SkipWorkoutSessionExerciseDto } from './dto/skip-workout-session-exercise.dto';
import { UpdateWorkoutSessionExerciseDto } from './dto/update-workout-session-exercise.dto';
import { WeekSummaryQueryDto } from './dto/week-summary-query.dto';
import { WorkoutDaySummaryResponseDto } from './dto/workout-day-summary-response.dto';
import { WorkoutSessionDetailResponseDto } from './dto/workout-session-detail-response.dto';
import { WorkoutSessionSummaryResponseDto } from './dto/workout-session-summary-response.dto';
import { WorkoutSessionsService } from './workout-sessions.service';

@Controller('workout-sessions')
export class WorkoutSessionsController {
  constructor(private readonly service: WorkoutSessionsService) {}

  // Story 07-01 — the Workout Ledger. Declared before `today` only for
  // readability; a bare `@Get()` and the literal `'today'` segment never
  // collide regardless of order.
  @Get()
  async findMany(@Query() query: ListWorkoutSessionsQueryDto): Promise<PaginatedResponse<WorkoutSessionSummaryResponseDto>> {
    const { items, pagination } = await this.service.findMany(query);
    return new PaginatedResponse(items, pagination);
  }

  @Get('today')
  async getToday(): Promise<TodayWorkoutSessionResponseDto> {
    return this.service.getToday();
  }

  // Story 08-03 — any calendar day's workout (read-only), for the
  // Dashboard's tappable week strip. Declared before `:id`.
  @Get('day/:date')
  async getDay(@Param() params: WorkoutDayParamDto): Promise<TodayWorkoutSessionResponseDto> {
    return this.service.getDay(params.date);
  }

  @Patch('today/exercises/:exerciseId')
  async setExerciseDone(
    @Param('exerciseId') exerciseId: string,
    @Body() dto: UpdateWorkoutSessionExerciseDto,
  ): Promise<TodayWorkoutExerciseResponseDto> {
    return this.service.setExerciseDone(exerciseId, dto.isDone);
  }

  // Story 20-01 — skip with a required reason (PUT again to edit it).
  @Put('today/exercises/:exerciseId/skip')
  async skipExercise(
    @Param('exerciseId') exerciseId: string,
    @Body() dto: SkipWorkoutSessionExerciseDto,
  ): Promise<TodayWorkoutExerciseResponseDto> {
    return this.service.skipExercise(exerciseId, dto.reason);
  }

  @Delete('today/exercises/:exerciseId/skip')
  async unskipExercise(@Param('exerciseId') exerciseId: string): Promise<TodayWorkoutExerciseResponseDto> {
    return this.service.unskipExercise(exerciseId);
  }

  @Post('today/complete')
  @HttpCode(201)
  async completeToday(): Promise<CompletionSummaryResponseDto> {
    return this.service.completeToday();
  }

  // Story 06-04, step 1 — the client PUTs its selfie's bytes straight to R2
  // using this URL; they never pass through this backend at all.
  @Post('today/selfie/upload-url')
  async createSelfieUploadUrl(@Body() dto: CreateSelfieUploadUrlDto): Promise<SelfieUploadUrlResponseDto> {
    return this.service.createSelfieUploadUrl(dto.contentType);
  }

  // Story 06-04, step 2 — called only after the client's direct PUT to R2
  // succeeds; attaches the now-confirmed object to today's session.
  @Post('today/selfie/confirm')
  @HttpCode(201)
  async confirmSelfie(@Body() dto: ConfirmSelfieUploadDto): Promise<SelfieResponseDto> {
    return this.service.confirmTodaysSelfie(dto.key);
  }

  // Story 08-02 — must be declared before `:id` below, or `:id` would
  // swallow this literal segment first.
  @Get('week-summary')
  async getWeekSummary(@Query() query: WeekSummaryQueryDto): Promise<WorkoutDaySummaryResponseDto[]> {
    return this.service.getWeekSummary(query.from, query.to);
  }

  // Story 07-02 — declared last, after every literal segment above
  // (`today/...`, `week-summary`), so `:id` never has a chance to shadow
  // one of those routes.
  @Get(':id')
  async findOne(@Param('id') id: string): Promise<WorkoutSessionDetailResponseDto> {
    return this.service.findSessionDetail(id);
  }
}
