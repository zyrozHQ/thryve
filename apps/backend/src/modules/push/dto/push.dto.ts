import { Type } from 'class-transformer';
import { IsBoolean, IsDefined, IsOptional, IsString, IsUrl, MaxLength, MinLength, ValidateNested } from 'class-validator';

export class PushKeysDto {
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  p256dh!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  auth!: string;
}

/** `POST /push/subscriptions` — the browser's `PushSubscription.toJSON()`
 * plus which optional reminders this device wants. Upserts by endpoint. */
export class SubscribeDto {
  @IsUrl({ protocols: ['https'], require_protocol: true, require_tld: false })
  @MaxLength(1000)
  endpoint!: string;

  @IsDefined()
  @ValidateNested()
  @Type(() => PushKeysDto)
  keys!: PushKeysDto;

  @IsOptional()
  @IsBoolean()
  mealReminders?: boolean;

  @IsOptional()
  @IsBoolean()
  weighInReminders?: boolean;
}

export class UnsubscribeDto {
  @IsString()
  @MinLength(1)
  @MaxLength(1000)
  endpoint!: string;
}

export interface SubscriptionView {
  endpoint: string;
  mealReminders: boolean;
  weighInReminders: boolean;
}
