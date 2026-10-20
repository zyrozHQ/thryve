import { Injectable, NotFoundException } from '@nestjs/common';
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

  async findById(id: string): Promise<ExerciseResponseDto> {
    const exercise = await this.repository.findById(id);
    if (!exercise) throw new NotFoundException(`Exercise ${id} not found`);
    return ExerciseResponseDto.detail(exercise);
  }

  /**
   * Resolves an exercise's `relatedExercises` ids to full summaries — user
   * follow-up on Story 02-03, surfacing this data after all (supersedes
   * `docs/spec/spec.md#09`'s original "left unused" note, now updated
   * there too).
   */
  async findRelated(id: string): Promise<ExerciseResponseDto[]> {
    const exercise = await this.repository.findById(id);
    if (!exercise) throw new NotFoundException(`Exercise ${id} not found`);
    const related = await this.repository.findByIds(exercise.relatedExercises);
    return related.map(ExerciseResponseDto.from);
  }
}
