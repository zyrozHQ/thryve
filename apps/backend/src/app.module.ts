import { MiddlewareConsumer, Module, NestModule, RequestMethod } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ApiKeyGuard } from './core/auth/api-key.guard';
import { ScheduleModule } from '@nestjs/schedule';
import configuration from './core/config/configuration';
import { validationSchema } from './core/config/validation.schema';
import { DatabaseModule } from './core/database/database.module';
import { RequestIdMiddleware } from './core/middleware/request-id.middleware';
import { StorageModule } from './core/storage/storage.module';
import { HealthModule } from './modules/health/health.module';
import { ProfileModule } from './modules/profile/profile.module';
import { ExercisesModule } from './modules/exercises/exercises.module';
import { HabitsModule } from './modules/habits/habits.module';
import { PlannerModule } from './modules/planner/planner.module';
import { WorkoutSessionsModule } from './modules/workout-sessions/workout-sessions.module';
import { WeightLogsModule } from './modules/weight-logs/weight-logs.module';
import { AdminModule } from './modules/admin/admin.module';
import { DietModule } from './modules/diet/diet.module';
import { GoalsModule } from './modules/goals/goals.module';
import { PushModule } from './modules/push/push.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      validationSchema,
      envFilePath: process.env.NODE_ENV === 'test' ? 'apps/backend/.env.test' : 'apps/backend/.env',
    }),
    // Powers `HabitSweepService`'s end-of-day `@Cron` job (Story 04-03) —
    // registered once here, not per-feature-module, per NestJS convention.
    ScheduleModule.forRoot(),
    DatabaseModule,
    StorageModule,
    HealthModule,
    ProfileModule,
    ExercisesModule,
    HabitsModule,
    PlannerModule,
    WorkoutSessionsModule,
    WeightLogsModule,
    AdminModule,
    DietModule,
    GoalsModule,
    PushModule,
  ],
  // Production readiness — every route needs the API key unless @Public().
  providers: [{ provide: APP_GUARD, useClass: ApiKeyGuard }],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    // Express 5 / path-to-regexp v8 require a named wildcard, not bare '*'.
    consumer.apply(RequestIdMiddleware).forRoutes({ path: '*path', method: RequestMethod.ALL });
  }
}
