import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import webpush from 'web-push';

/** PWA — the one place that talks to browser push services (swapped for a
 * fake in the e2e suite). Throws with `statusCode` when a push service
 * refuses; 404/410 mean the subscription is gone. */
export const PUSH_SENDER = Symbol('PUSH_SENDER');

export interface PushTarget {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

export interface PushSender {
  send(subscription: PushTarget, payload: string): Promise<void>;
}

@Injectable()
export class WebPushSender implements PushSender {
  private readonly logger = new Logger(WebPushSender.name);
  private readonly configured: boolean;

  constructor(config: ConfigService) {
    const publicKey = config.get<string>('push.vapidPublicKey') ?? '';
    const privateKey = config.get<string>('push.vapidPrivateKey') ?? '';
    const subject = config.get<string>('push.vapidSubject') ?? '';
    this.configured = !!(publicKey && privateKey && subject);
    if (this.configured) {
      webpush.setVapidDetails(subject, publicKey, privateKey);
    } else {
      this.logger.warn('VAPID keys are not set — Web Push reminders are off.');
    }
  }

  async send(subscription: PushTarget, payload: string): Promise<void> {
    if (!this.configured) return;
    await webpush.sendNotification(subscription, payload, { TTL: 60 * 60 });
  }
}
