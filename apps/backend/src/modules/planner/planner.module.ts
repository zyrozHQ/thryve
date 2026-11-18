import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ExercisesModule } from '../exercises/exercises.module';
import { DatedPlansRepository } from './dated-plans.repository';
import { PlannerDatesController } from './planner-dates.controller';
import { PlannerController } from './planner.controller';
import { PlannerRepository } from './planner.repository';
import { PlannerService } from './planner.service';
import { DatedPlan, DatedPlanSchema } from './schemas/dated-plan.schema';
import { PlannerDay, PlannerDaySchema } from './schemas/planner-day.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: PlannerDay.name, schema: PlannerDaySchema },
      { name: DatedPlan.name, schema: DatedPlanSchema },
    ]),
    ExercisesModule,
  ],
  // `PlannerDatesController` first: Nest matches routes in registration
  // order, and its `planner/dates/:date` is more specific than any
  // `planner/:day...` route (they never actually overlap — different
  // segment counts or methods — but this keeps it unambiguous).
  controllers: [PlannerDatesController, PlannerController],
  providers: [PlannerService, PlannerRepository, DatedPlansRepository],
  // `PlannerService` — WorkoutSessionsModule resolves "the plan for a date"
  // through it (Stories 06-02, 17-01). `PlannerRepository` stays exported
  // for raw-shape consumers.
  exports: [PlannerRepository, PlannerService],
})
export class PlannerModule {}
