import { Controller, Get, Param, Query } from '@nestjs/common';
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

  // Declared before `:id` — not strictly required for Express's router
  // (different segment counts never collide), but keeps the more specific
  // route visually first.
  @Get(':id/related')
  async findRelated(@Param('id') id: string): Promise<ExerciseResponseDto[]> {
    return this.service.findRelated(id);
  }

  @Get(':id')
  async findOne(@Param('id') id: string): Promise<ExerciseResponseDto> {
    return this.service.findById(id);
  }
}
