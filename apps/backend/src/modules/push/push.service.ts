import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DietPlansService } from '../diet/diet-plans.service';
import { Goal } from '../goals/schemas/goal.schema';
import { addDays, dateToString, startOfDay } from '../habits/date.util';
import { CompletionStatus, HabitCompletion } from '../habits/schemas/habit-completion.schema';
import { Habit, HabitDocument } from '../habits/schemas/habit.schema';
import { SubscribeDto, SubscriptionView } from './dto/push.dto';
import { dueReminders, Reminder, ReminderMealDay } from './push-reminders';
import { PUSH_SENDER, PushSender } from './push-sender';
import { PushSent, PushState, PushSubscription, PushSubscriptionDocument } from './schemas/push.schemas';

/** A dispatch never looks further back than this, so a server that slept for
 * hours doesn't wake up and send a pile of stale reminders. */
const MAX_LOOKBACK_MS = 15 * 60_000;

@Injectable()
export class PushService {
  private readonly logger = new Logger(PushService.name);

  constructor(
    @InjectModel(PushSubscription.name) private readonly subscriptions: Model<PushSubscriptionDocument>,
    @InjectModel(PushSent.name) private readonly sentLog: Model<PushSent>,
    @InjectModel(PushState.name) private readonly state: Model<PushState>,
    @InjectModel(Habit.name) private readonly habits: Model<HabitDocument>,
    @InjectModel(HabitCompletion.name) private readonly completions: Model<HabitCompletion>,
    @InjectModel(Goal.name) private readonly goals: Model<Goal>,
    private readonly dietPlans: DietPlansService,
    @Inject(PUSH_SENDER) private readonly sender: PushSender,
    private readonly config: ConfigService,
  ) {}

  publicKey(): string | null {
    return this.config.get<string>('push.vapidPublicKey') || null;
  }

  isConfigured(): boolean {
    return !!(this.publicKey() && this.config.get<string>('push.vapidPrivateKey') && this.config.get<string>('push.vapidSubject'));
  }

  async subscribe(dto: SubscribeDto): Promise<SubscriptionView> {
    const set: Record<string, unknown> = { keys: dto.keys };
    if (dto.mealReminders !== undefined) set.mealReminders = dto.mealReminders;
    if (dto.weighInReminders !== undefined) set.weighInReminders = dto.weighInReminders;
    const doc = await this.subscriptions
      .findOneAndUpdate({ endpoint: dto.endpoint }, { $set: set }, { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true })
      .exec();
    return { endpoint: doc.endpoint, mealReminders: doc.mealReminders, weighInReminders: doc.weighInReminders };
  }

  async unsubscribe(endpoint: string): Promise<void> {
    await this.subscriptions.deleteOne({ endpoint }).exec();
  }

  /** Sends every reminder that came due since the last dispatch, each once. */
  async dispatch(now = new Date()): Promise<{ sent: number }> {
    const last = await this.state.findOne({ key: 'dispatch' }).exec();
    const floor = new Date(now.getTime() - MAX_LOOKBACK_MS);
    const from = last && last.lastDispatchAt > floor ? last.lastDispatchAt : floor;
    await this.state.updateOne({ key: 'dispatch' }, { $set: { lastDispatchAt: now } }, { upsert: true }).exec();
    if (from >= now) return { sent: 0 };

    const subs = await this.subscriptions.find().exec();
    if (subs.length === 0) return { sent: 0 };

    const reminders = await this.remindersBetween(from, now, subs.some((s) => s.mealReminders));
    let sent = 0;
    for (const reminder of reminders) {
      if (!(await this.claim(reminder.key))) continue;
      const targets = subs.filter((s) => (reminder.kind === 'meal' ? s.mealReminders : reminder.kind === 'weighin' ? s.weighInReminders : true));
      sent += await this.sendToAll(targets, { title: reminder.title, body: reminder.body, url: reminder.url, tag: reminder.key });
    }
    return { sent };
  }

  async sendTest(): Promise<{ sent: number }> {
    const subs = await this.subscriptions.find().exec();
    const sent = await this.sendToAll(subs, { title: 'Thryve', body: 'Reminders are on for this device.', url: '/progress/notifications', tag: 'test' });
    return { sent };
  }

  private async remindersBetween(from: Date, to: Date, withMeals: boolean): Promise<Reminder[]> {
    const days: string[] = [];
    for (let d = startOfDay(from); d <= addDays(startOfDay(to), 1); d = addDays(d, 1)) days.push(dateToString(d));

    const [habits, done, goal] = await Promise.all([
      this.habits.find({ remindersEnabled: true }).exec(),
      this.completions.find({ date: { $in: days }, status: CompletionStatus.Done }).exec(),
      this.goals.findOne({ key: 'active' }).exec(),
    ]);

    const mealDays: ReminderMealDay[] = [];
    if (withMeals) {
      for (const date of days) {
        try {
          const day = await this.dietPlans.getDay(date);
          mealDays.push({ date, meals: day.meals });
        } catch (error) {
          this.logger.warn(`Couldn't load the diet day ${date}: ${(error as Error).message}`);
        }
      }
    }

    return dueReminders({
      from,
      to,
      habits: habits.map((h) => ({
        id: h._id.toString(),
        name: h.name,
        repeat: h.repeat,
        selectedDays: h.selectedDays,
        date: h.date,
        timeOfDay: h.timeOfDay,
        remindersEnabled: h.remindersEnabled,
        remindBeforeMinutes: h.remindBeforeMinutes,
      })),
      done: new Set(done.map((c) => `${c.habitId.toString()}|${c.date}`)),
      weighInDay: goal?.weighInDay ?? null,
      mealDays,
    });
  }

  /** True when this dispatch is the first to claim the reminder. */
  private async claim(key: string): Promise<boolean> {
    try {
      await this.sentLog.create({ key });
      return true;
    } catch (error) {
      if ((error as { code?: number }).code === 11000) return false;
      throw error;
    }
  }

  private async sendToAll(subs: PushSubscriptionDocument[], payload: { title: string; body: string; url: string; tag: string }): Promise<number> {
    let sent = 0;
    const body = JSON.stringify(payload);
    for (const sub of subs) {
      try {
        await this.sender.send({ endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } }, body);
        sent += 1;
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) {
          await this.subscriptions.deleteOne({ _id: sub._id }).exec();
        } else {
          this.logger.warn(`Push to ${new URL(sub.endpoint).host} failed: ${status ?? (error as Error).message}`);
        }
      }
    }
    return sent;
  }
}
