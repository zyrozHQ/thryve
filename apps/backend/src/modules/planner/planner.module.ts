import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ExercisesModule } from '../exercises/exercises.module';
import { PlannerController } from './planner.controller';
import { PlannerRepository } from './planner.repository';
import { PlannerService } from './planner.service';
import { PlannerDay, PlannerDaySchema } from './schemas/planner-day.schema';

@Module({
  imports: [MongooseModule.forFeature([{ name: PlannerDay.name, schema: PlannerDaySchema }]), ExercisesModule],
  controllers: [PlannerController],
  providers: [PlannerService, PlannerRepository],
  // `PlannerService` — Story 06-02's WorkoutSessionsModule needs today's
  // planner entries fully resolved (name/photo), the same shape
  // `PlannerService.findByDay` already returns, not raw entries.
  // `PlannerRepository` is exported too in case a future consumer needs
  // the raw shape the way Story 06-01 originally did.
  exports: [PlannerRepository, PlannerService],
})
export class PlannerModule {}
