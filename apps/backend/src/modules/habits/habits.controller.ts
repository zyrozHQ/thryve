import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { CreateHabitDto, UpdateHabitDto } from './dto/create-habit.dto';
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
