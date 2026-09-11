import { Injectable } from '@nestjs/common';
import { ApiPaginationMeta } from '@shared-types';
import { ExerciseResponseDto } from './dto/exercise-response.dto';
import { ListExercisesQueryDto } from './dto/list-exercises-query.dto';
import { ExercisesRepository } from './exercises.repository';

export interface FindExercisesResult {
  items: ExerciseResponseDto[];
  pagination: ApiPaginationMeta;
}

@Injectable()
export class ExercisesService {
  constructor(private readonly repository: ExercisesRepository) {}

  async findMany(query: ListExercisesQueryDto): Promise<FindExercisesResult> {
    const { items, total } = await this.repository.findMany({
      bodyPart: query.bodyPart,
      search: query.search,
      page: query.page,
      limit: query.limit,
    });

    return {
      items: items.map(ExerciseResponseDto.from),
      pagination: {
        totalItems: total,
        itemsPerPage: query.limit,
        totalPages: Math.ceil(total / query.limit),
        currentPage: query.page,
      },
    };
  }
}
