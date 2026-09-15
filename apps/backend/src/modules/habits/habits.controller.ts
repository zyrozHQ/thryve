import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { CreateHabitDto } from './dto/create-habit.dto';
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
}
