import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { AddPlannerExerciseDto } from './dto/add-planner-exercise.dto';
import { PlannerEntryResponseDto } from './dto/planner-day-response.dto';
import { UpdatePlannerExerciseDto } from './dto/update-planner-exercise.dto';
import { DatedPlanResponseDto } from './dto/dated-plan-response.dto';
import {
  DatedPlanSummaryDto,
  ListDatedPlansQueryDto,
  MakeRecurringDto,
  MakeRecurringResponseDto,
  MoveDatedPlanDto,
  PlannerDateParamDto,
  SetDatedPlanDto,
} from './dto/set-dated-plan.dto';
import { PlannerService } from './planner.service';

/**
 * Story 17-01 — one-time workout plans by calendar date
 * (`docs/spec/spec.md#17-01`). Three path segments (`planner/dates/:date`),
 * so it never collides with the weekly `planner/:day` routes.
 */
@Controller('planner/dates')
export class PlannerDatesController {
  constructor(private readonly service: PlannerService) {}

  // Story 17-05 — `planner/dates` itself. This controller is registered
  // before `PlannerController`, so the literal wins over `planner/:day`.
  @Get()
  async listRange(@Query() query: ListDatedPlansQueryDto): Promise<DatedPlanSummaryDto[]> {
    return this.service.listRange(query.from, query.to);
  }

  @Get(':date')
  async findForDate(@Param() params: PlannerDateParamDto): Promise<DatedPlanResponseDto> {
    return this.service.findForDate(params.date);
  }

  @Put(':date')
  async setDatedPlan(@Param() params: PlannerDateParamDto, @Body() dto: SetDatedPlanDto): Promise<DatedPlanResponseDto> {
    return this.service.setDatedPlan(params.date, dto.exercises);
  }

  @Delete(':date')
  @HttpCode(204)
  async deleteDatedPlan(@Param() params: PlannerDateParamDto): Promise<void> {
    await this.service.deleteDatedPlan(params.date);
  }

  // Story 17-02 — single-entry edits. The first change to a date without a
  // one-time plan copies its weekday plan, then applies the change.
  @Post(':date/exercises')
  @HttpCode(201)
  async addExercise(@Param() params: PlannerDateParamDto, @Body() dto: AddPlannerExerciseDto): Promise<PlannerEntryResponseDto> {
    return this.service.addDatedExercise(params.date, dto.exerciseId);
  }

  @Patch(':date/exercises/:entryId')
  async updateExercise(
    @Param() params: PlannerDateParamDto,
    @Param('entryId') entryId: string,
    @Body() dto: UpdatePlannerExerciseDto,
  ): Promise<PlannerEntryResponseDto> {
    return this.service.updateDatedExercise(params.date, entryId, dto);
  }

  @Delete(':date/exercises/:entryId')
  @HttpCode(204)
  async removeExercise(@Param() params: PlannerDateParamDto, @Param('entryId') entryId: string): Promise<void> {
    await this.service.removeDatedExercise(params.date, entryId);
  }

  @Post(':date/exercises/:entryId/swap')
  @HttpCode(200)
  async swapExercise(
    @Param() params: PlannerDateParamDto,
    @Param('entryId') entryId: string,
    @Body() dto: AddPlannerExerciseDto,
  ): Promise<PlannerEntryResponseDto> {
    return this.service.swapDatedExercise(params.date, entryId, dto.exerciseId);
  }

  @Post(':date/move')
  @HttpCode(200)
  async move(@Param() params: PlannerDateParamDto, @Body() dto: MoveDatedPlanDto): Promise<DatedPlanResponseDto> {
    return this.service.moveDatedPlan(params.date, dto.to);
  }

  // Story 17-04 — copy this date's one-time plan into a weekday's plan.
  @Post(':date/make-recurring')
  @HttpCode(200)
  async makeRecurring(@Param() params: PlannerDateParamDto, @Body() dto: MakeRecurringDto): Promise<MakeRecurringResponseDto> {
    return this.service.makeRecurring(params.date, dto.day, dto.mode);
  }
}
