import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ProfileModule } from '../profile/profile.module';
import { WeightLog, WeightLogSchema } from '../weight-logs/schemas/weight-log.schema';
import { AdminGoalController, GoalController } from './goals.controller';
import { GoalsService } from './goals.service';
import { Goal, GoalSchema } from './schemas/goal.schema';

/** Story 19-03 — weight goal with weekly checkpoints. */
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Goal.name, schema: GoalSchema },
      { name: WeightLog.name, schema: WeightLogSchema },
    ]),
    ProfileModule,
  ],
  controllers: [GoalController, AdminGoalController],
  providers: [GoalsService],
})
export class GoalsModule {}
