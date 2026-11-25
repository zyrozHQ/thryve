import { Body, Controller, Delete, Get, HttpCode, Param, ParseEnumPipe, Patch, Post } from '@nestjs/common';
import { AddPlannerExerciseDto } from './dto/add-planner-exercise.dto';
import { CloneDayResponseDto, PlannerDayResponseDto, PlannerEntryResponseDto } from './dto/planner-day-response.dto';
import { UpdatePlannerExerciseDto } from './dto/update-planner-exercise.dto';
import { DayOfWeek } from '../habits/schemas/habit.schema';
import { PlannerService } from './planner.service';

@Controller('planner')
export class PlannerController {
  constructor(private readonly service: PlannerService) {}

  @Get(':day')
  async findByDay(@Param('day', new ParseEnumPipe(DayOfWeek)) day: DayOfWeek): Promise<PlannerDayResponseDto> {
    return this.service.findByDay(day);
  }

  @Post(':day/exercises')
  @HttpCode(201)
  async addExercise(
    @Param('day', new ParseEnumPipe(DayOfWeek)) day: DayOfWeek,
    @Body() dto: AddPlannerExerciseDto,
  ): Promise<PlannerEntryResponseDto> {
    return this.service.addExercise(day, dto.exerciseId);
  }

  /** Story 14-01 — append another day's exercises (skips duplicates and hidden). */
  @Post(':day/clone-from/:sourceDay')
  @HttpCode(200)
  async cloneFrom(
    @Param('day', new ParseEnumPipe(DayOfWeek)) day: DayOfWeek,
    @Param('sourceDay', new ParseEnumPipe(DayOfWeek)) sourceDay: DayOfWeek,
  ): Promise<CloneDayResponseDto> {
    return this.service.cloneFrom(day, sourceDay);
  }

  @Patch(':day/exercises/:entryId')
  async updateExercise(
    @Param('day', new ParseEnumPipe(DayOfWeek)) day: DayOfWeek,
    @Param('entryId') entryId: string,
    @Body() dto: UpdatePlannerExerciseDto,
  ): Promise<PlannerEntryResponseDto> {
    return this.service.updateExercise(day, entryId, dto);
  }

  @Delete(':day/exercises/:entryId')
  @HttpCode(204)
  async removeExercise(
    @Param('day', new ParseEnumPipe(DayOfWeek)) day: DayOfWeek,
    @Param('entryId') entryId: string,
  ): Promise<void> {
    await this.service.removeExercise(day, entryId);
  }
}
