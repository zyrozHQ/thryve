import { Injectable, Logger, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { Interval } from '@nestjs/schedule';
import { DietModule } from '../diet/diet.module';
import { Goal, GoalSchema } from '../goals/schemas/goal.schema';
import { HabitsModule } from '../habits/habits.module';
import { PushController } from './push.controller';
import { PUSH_SENDER, WebPushSender } from './push-sender';
import { PushService } from './push.service';
import { PushSent, PushSentSchema, PushState, PushStateSchema, PushSubscription, PushSubscriptionSchema } from './schemas/push.schemas';

/** Runs the dispatch every minute while the server is awake (never in tests). */
@Injectable()
export class PushScheduler {
  private readonly logger = new Logger(PushScheduler.name);

  constructor(
    private readonly service: PushService,
    private readonly config: ConfigService,
  ) {}

  @Interval('push-dispatch', 60_000)
  async tick(): Promise<void> {
    if (this.config.get<string>('app.nodeEnv') === 'test' || !this.service.isConfigured()) return;
    try {
      await this.service.dispatch();
    } catch (error) {
      this.logger.error(`Push dispatch failed: ${(error as Error).message}`);
    }
  }
}

/** PWA — Web Push reminders. */
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: PushSubscription.name, schema: PushSubscriptionSchema },
      { name: PushSent.name, schema: PushSentSchema },
      { name: PushState.name, schema: PushStateSchema },
      { name: Goal.name, schema: GoalSchema },
    ]),
    HabitsModule,
    DietModule,
  ],
  controllers: [PushController],
  providers: [PushService, PushScheduler, { provide: PUSH_SENDER, useClass: WebPushSender }],
})
export class PushModule {}
