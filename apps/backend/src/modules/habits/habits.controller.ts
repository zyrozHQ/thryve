import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { CreateHabitDto, UpdateHabitDto } from './dto/create-habit.dto';
import { GetDueHabitsQueryDto } from './dto/get-due-habits-query.dto';
import { HabitHistoryDay, HabitHistoryQueryDto } from './dto/habit-history.dto';
import { HabitResponseDto } from './dto/habit-response.dto';
import { SweepResponseDto } from './dto/sweep-response.dto';
import { HabitCompletionsService } from './habit-completions.service';
import { HabitSweepService } from './habit-sweep.service';
import { HabitsService } from './habits.service';

@Controller('habits')
export class HabitsController {
  constructor(
    private readonly service: HabitsService,
    private readonly completionsService: HabitCompletionsService,
    private readonly sweepService: HabitSweepService,
  ) {}

  // Catch-up end-of-day sweep — called by the app's splash screen on launch
  // (the server sleeps on Render's free plan, so the midnight @Cron can't be
  // relied on). Idempotent; returns the days it swept.
  @Post('sweep')
  @HttpCode(200)
  async sweep(): Promise<SweepResponseDto> {
    return SweepResponseDto.from(await this.sweepService.catchUp());
  }

  @Post()
  @HttpCode(201)
  async create(@Body() dto: CreateHabitDto): Promise<HabitResponseDto> {
    return this.service.create(dto);
  }

  // A plain array, not a paginated collection — a personal habit list has
  // no realistic case for pagination (unlike the 5,125-exercise catalog).
  @Get()
  async findAll(): Promise<HabitResponseDto[]> {
    return this.service.findAll();
  }

  // Declared before `:id` — Express/Nest matches routes in declaration
  // order, so `due` would otherwise be swallowed as an `:id` value (same
  // ordering concern as ExercisesController's `:id/related` vs `:id`).
  @Get('due')
  async findDue(@Query() query: GetDueHabitsQueryDto): Promise<HabitResponseDto[]> {
    return this.service.findDue(query.date);
  }

  /** Story 19-02 — the admin's last-N-days strip. */
  @Get(':id/history')
  async history(@Param('id') id: string, @Query() query: HabitHistoryQueryDto): Promise<HabitHistoryDay[]> {
    return this.service.history(id, query.days);
  }

  @Get(':id')
  async findOne(@Param('id') id: string): Promise<HabitResponseDto> {
    return this.service.findById(id);
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() dto: UpdateHabitDto): Promise<HabitResponseDto> {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@Param('id') id: string): Promise<void> {
    await this.service.remove(id);
  }

  // MARK: Story 04-02 — check off / un-check for today

  @Post(':id/completions/:date')
  @HttpCode(201)
  async markDone(@Param('id') id: string, @Param('date') date: string): Promise<void> {
    await this.completionsService.markDone(id, date);
  }

  @Delete(':id/completions/:date')
  @HttpCode(204)
  async unmarkDone(@Param('id') id: string, @Param('date') date: string): Promise<void> {
    await this.completionsService.unmark(id, date);
  }
}
