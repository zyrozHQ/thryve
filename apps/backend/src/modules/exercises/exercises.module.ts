import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Exercise, ExerciseSchema } from './schemas/exercise.schema';

/**
 * Controller/service/repository land in Story 02-02 (the `GET /exercises`
 * browse/search/filter API) — this story only needs the schema registered
 * so `src/scripts/seed-exercises.ts` can inject its Model.
 */
@Module({
  imports: [MongooseModule.forFeature([{ name: Exercise.name, schema: ExerciseSchema }])],
  exports: [MongooseModule],
})
export class ExercisesModule {}
