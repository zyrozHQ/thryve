import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

/** PWA — one browser's Web Push subscription, with which optional
 * reminders it wants (habit reminders always go to every subscription). */
@Schema({ _id: false })
export class PushKeys {
  @Prop({ required: true })
  p256dh!: string;

  @Prop({ required: true })
  auth!: string;
}
const PushKeysSchema = SchemaFactory.createForClass(PushKeys);

@Schema({ timestamps: true, collection: 'push_subscriptions' })
export class PushSubscription {
  @Prop({ required: true, unique: true })
  endpoint!: string;

  @Prop({ type: PushKeysSchema, required: true })
  keys!: PushKeys;

  @Prop({ type: Boolean, default: false })
  mealReminders!: boolean;

  @Prop({ type: Boolean, default: true })
  weighInReminders!: boolean;
}
export type PushSubscriptionDocument = HydratedDocument<PushSubscription>;
export const PushSubscriptionSchema = SchemaFactory.createForClass(PushSubscription);

/** A reminder occurrence already sent (or claimed by a running dispatch), so
 * two dispatches never send it twice. Old rows expire after 3 days. */
@Schema({ collection: 'push_sent' })
export class PushSent {
  @Prop({ required: true, unique: true })
  key!: string;

  @Prop({ type: Date, default: () => new Date(), expires: 60 * 60 * 24 * 3 })
  sentAt!: Date;
}
export const PushSentSchema = SchemaFactory.createForClass(PushSent);

/** When the last dispatch ran — the next one covers the time since. */
@Schema({ collection: 'push_state' })
export class PushState {
  @Prop({ required: true, unique: true, default: 'dispatch' })
  key!: string;

  @Prop({ type: Date, required: true })
  lastDispatchAt!: Date;
}
export const PushStateSchema = SchemaFactory.createForClass(PushState);
