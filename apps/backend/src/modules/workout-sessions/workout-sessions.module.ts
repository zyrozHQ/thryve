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
  providers: [WorkoutSessionsService, WorkoutSessionsRepository],
})
export class WorkoutSessionsModule {}
