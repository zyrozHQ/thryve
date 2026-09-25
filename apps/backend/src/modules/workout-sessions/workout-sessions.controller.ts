import { Body, Controller, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { CompletionSummaryResponseDto } from './dto/completion-summary-response.dto';
import { TodayWorkoutExerciseResponseDto, TodayWorkoutSessionResponseDto } from './dto/today-workout-session-response.dto';
import { UpdateWorkoutSessionExerciseDto } from './dto/update-workout-session-exercise.dto';
import { WorkoutSessionsService } from './workout-sessions.service';

@Controller('workout-sessions')
export class WorkoutSessionsController {
  constructor(private readonly service: WorkoutSessionsService) {}

  @Get('today')
  async getToday(): Promise<TodayWorkoutSessionResponseDto> {
    return this.service.getToday();
  }

  @Patch('today/exercises/:exerciseId')
  async setExerciseDone(
    @Param('exerciseId') exerciseId: string,
    @Body() dto: UpdateWorkoutSessionExerciseDto,
  ): Promise<TodayWorkoutExerciseResponseDto> {
    return this.service.setExerciseDone(exerciseId, dto.isDone);
  }

  @Post('today/complete')
  @HttpCode(201)
  async completeToday(): Promise<CompletionSummaryResponseDto> {
    return this.service.completeToday();
  }
}
