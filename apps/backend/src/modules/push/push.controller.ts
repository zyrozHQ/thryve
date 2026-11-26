import { Body, Controller, Delete, Get, HttpCode, Post } from '@nestjs/common';
import { SubscribeDto, SubscriptionView, UnsubscribeDto } from './dto/push.dto';
import { PushService } from './push.service';

/** PWA — Web Push reminders (habit, weigh-in, meal). */
@Controller('push')
export class PushController {
  constructor(private readonly service: PushService) {}

  @Get('vapid-public-key')
  vapidPublicKey(): { publicKey: string | null } {
    return { publicKey: this.service.publicKey() };
  }

  @Post('subscriptions')
  @HttpCode(201)
  subscribe(@Body() dto: SubscribeDto): Promise<SubscriptionView> {
    return this.service.subscribe(dto);
  }

  @Delete('subscriptions')
  @HttpCode(204)
  async unsubscribe(@Body() dto: UnsubscribeDto): Promise<void> {
    await this.service.unsubscribe(dto.endpoint);
  }

  /** Called every minute by the server's own timer and, in production, by an
   * external cron (Render's free plan sleeps, so the timer alone can't be
   * relied on). Safe to call any time: each reminder is sent once. */
  @Post('dispatch')
  @HttpCode(200)
  dispatch(): Promise<{ sent: number }> {
    return this.service.dispatch();
  }

  @Post('test')
  @HttpCode(200)
  test(): Promise<{ sent: number }> {
    return this.service.sendTest();
  }
}
