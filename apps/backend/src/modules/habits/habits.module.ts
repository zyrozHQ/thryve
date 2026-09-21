import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { HabitCompletionsRepository } from './habit-completions.repository';
import { HabitCompletionsService } from './habit-completions.service';
import { HabitStreakService } from './habit-streak.service';
import { HabitSweepService } from './habit-sweep.service';
import { HabitsController } from './habits.controller';
import { HabitsRepository } from './habits.repository';
import { HabitsService } from './habits.service';
import { HabitCompletion, HabitCompletionSchema } from './schemas/habit-completion.schema';
import { Habit, HabitSchema } from './schemas/habit.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Habit.name, schema: HabitSchema },
      { name: HabitCompletion.name, schema: HabitCompletionSchema },
    ]),
  ],
  controllers: [HabitsController],
  providers: [
    HabitsService,
    HabitsRepository,
    HabitCompletionsService,
    HabitCompletionsRepository,
    HabitStreakService,
    HabitSweepService,
  ],
  exports: [MongooseModule, HabitSweepService],
})
export class HabitsModule {}
