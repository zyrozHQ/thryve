import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { CreateHabitDto, UpdateHabitDto } from './dto/create-habit.dto';
import { GetDueHabitsQueryDto } from './dto/get-due-habits-query.dto';
import { HabitResponseDto } from './dto/habit-response.dto';
import { HabitsService } from './habits.service';

@Controller('habits')
export class HabitsController {
  constructor(private readonly service: HabitsService) {}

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
}
