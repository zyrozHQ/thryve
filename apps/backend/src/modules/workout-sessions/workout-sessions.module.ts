import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PlannerModule } from '../planner/planner.module';
import { WorkoutSession, WorkoutSessionSchema } from './schemas/workout-session.schema';
import { WorkoutSessionsController } from './workout-sessions.controller';
import { WorkoutSessionsRepository } from './workout-sessions.repository';
import { WorkoutSessionsService } from './workout-sessions.service';

@Module({
  imports: [MongooseModule.forFeature([{ name: WorkoutSession.name, schema: WorkoutSessionSchema }]), PlannerModule],
  controllers: [WorkoutSessionsController],
  // `ObjectStorageService` (Story 06-04, generalized in Story 09-01) comes
  // from the global `StorageModule` — no local provider needed here.
  providers: [WorkoutSessionsService, WorkoutSessionsRepository],
})
export class WorkoutSessionsModule {}
