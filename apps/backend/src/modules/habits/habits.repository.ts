import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Habit, HabitDocument } from './schemas/habit.schema';

@Injectable()
export class HabitsRepository {
  constructor(@InjectModel(Habit.name) private model: Model<HabitDocument>) {}

  async create(data: Partial<Habit>): Promise<HabitDocument> {
    return this.model.create(data);
  }

  // No soft-delete filter — see the `Habit` schema's doc comment on why
  // habits are hard-deleted, unlike this repo's usual convention.
  async findAll(): Promise<HabitDocument[]> {
    return this.model.find().exec();
  }
}
