import { Controller, Get, Query } from '@nestjs/common';
import { PaginatedResponse } from '../../core/interceptors/paginated-response';
import { ExerciseResponseDto } from './dto/exercise-response.dto';
import { ListExercisesQueryDto } from './dto/list-exercises-query.dto';
import { ExercisesService } from './exercises.service';

@Controller('exercises')
export class ExercisesController {
  constructor(private readonly service: ExercisesService) {}

  @Get()
  async findMany(@Query() query: ListExercisesQueryDto): Promise<PaginatedResponse<ExerciseResponseDto>> {
    const { items, pagination } = await this.service.findMany(query);
    return new PaginatedResponse(items, pagination);
  }
}
