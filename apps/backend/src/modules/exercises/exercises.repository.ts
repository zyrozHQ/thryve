import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
// Mongoose 9.x renamed `FilterQuery<T>` to `QueryFilter<T>`.
import { Model, QueryFilter } from 'mongoose';
import { Exercise, ExerciseDocument } from './schemas/exercise.schema';

export interface FindExercisesOptions {
  bodyPart?: string;
  search?: string;
  page: number;
  limit: number;
}

export interface FindExercisesResult {
  items: ExerciseDocument[];
  total: number;
}

/** Escapes regex special characters in free-text search input — without
 * this, a search term like `.` or `(` would be interpreted as regex syntax
 * instead of a literal character. */
function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

@Injectable()
export class ExercisesRepository {
  constructor(@InjectModel(Exercise.name) private model: Model<ExerciseDocument>) {}

  async findMany({ bodyPart, search, page, limit }: FindExercisesOptions): Promise<FindExercisesResult> {
    const filter: QueryFilter<Exercise> = { deletedAt: null };
    if (bodyPart) filter.bodyParts = bodyPart;
    if (search) filter.name = { $regex: escapeRegExp(search), $options: 'i' };

    const [items, total] = await Promise.all([
      this.model
        .find(filter)
        .sort({ name: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .exec(),
      this.model.countDocuments(filter).exec(),
    ]);

    return { items, total };
  }
}
