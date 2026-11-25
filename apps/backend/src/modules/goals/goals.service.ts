import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { addDays, dateToString, dayOfWeekFor, parseDateString, startOfDay } from '../habits/date.util';
import { DayOfWeek } from '../habits/schemas/habit.schema';
import { ProfileRepository } from '../profile/profile.repository';
import { WeightLog, WeightLogDocument } from '../weight-logs/schemas/weight-log.schema';
import { GoalView, SetGoalDto } from './dto/goal.dto';
import { Goal, GoalDocument } from './schemas/goal.schema';

const round1 = (v: number) => Math.round(v * 10) / 10;
const DAY_MS = 86_400_000;

@Injectable()
export class GoalsService {
  constructor(
    @InjectModel(Goal.name) private goals: Model<GoalDocument>,
    @InjectModel(WeightLog.name) private weightLogs: Model<WeightLogDocument>,
    private readonly profiles: ProfileRepository,
  ) {}

  async get(): Promise<GoalView | null> {
    const goal = await this.goals.findOne({ key: 'active' }).exec();
    return goal ? this.view(goal) : null;
  }

  async set(dto: SetGoalDto): Promise<GoalView> {
    const start = parseDateString(dto.startDate);
    const target = parseDateString(dto.targetDate);
    if (target <= start) throw new BadRequestException('targetDate must be after startDate');
    const weighInDay = dto.weighInDay ?? DayOfWeek.Wed;
    const checkpoints = dto.checkpoints
      ? [...dto.checkpoints].map((c) => ({ date: dateToString(parseDateString(c.date)), targetKg: round1(c.targetKg) })).sort((a, b) => a.date.localeCompare(b.date))
      : straightLine(start, dto.startWeightKg, target, dto.targetWeightKg, weighInDay);

    const goal = await this.goals
      .findOneAndUpdate(
        { key: 'active' },
        {
          $set: {
            startDate: dateToString(start),
            startWeightKg: dto.startWeightKg,
            targetDate: dateToString(target),
            targetWeightKg: dto.targetWeightKg,
            weighInDay,
            checkpoints,
          },
          $setOnInsert: { key: 'active' },
        },
        { upsert: true, returnDocument: 'after' },
      )
      .exec();
    await this.profiles.upsert({ goalWeightKg: dto.targetWeightKg });
    return this.view(goal);
  }

  private async view(goal: GoalDocument): Promise<GoalView> {
    const latest = await this.weightLogs.findOne({ date: { $gte: goal.startDate } }).sort({ date: -1 }).exec();
    const checkpoint = latest
      ? ([...goal.checkpoints].reverse().find((c) => c.date <= latest.date) ?? { date: goal.startDate, targetKg: goal.startWeightKg })
      : null;
    const today = startOfDay(new Date());
    const daysLeft = Math.max(0, Math.round((parseDateString(goal.targetDate).getTime() - today.getTime()) / DAY_MS));
    return {
      startDate: goal.startDate,
      startWeightKg: goal.startWeightKg,
      targetDate: goal.targetDate,
      targetWeightKg: goal.targetWeightKg,
      weighInDay: goal.weighInDay,
      checkpoints: goal.checkpoints.map((c) => ({ date: c.date, targetKg: c.targetKg })),
      progress: {
        latestWeighIn: latest ? { date: latest.date, weightKg: latest.weightKg } : null,
        checkpoint: checkpoint ? { date: checkpoint.date, targetKg: checkpoint.targetKg } : null,
        onTrack: latest && checkpoint ? latest.weightKg <= checkpoint.targetKg : null,
        behindKg: latest && checkpoint ? Math.max(0, round1(latest.weightKg - checkpoint.targetKg)) : null,
        daysLeft,
      },
    };
  }
}

/** Every weigh-in day after the start up to the target date, plus the
 * target date itself, on a straight line from start to target weight. */
export function straightLine(start: Date, startKg: number, target: Date, targetKg: number, weighInDay: DayOfWeek): { date: string; targetKg: number }[] {
  const total = (target.getTime() - start.getTime()) / DAY_MS;
  const at = (d: Date) => round1(startKg + ((targetKg - startKg) * ((d.getTime() - start.getTime()) / DAY_MS)) / total);
  const out: { date: string; targetKg: number }[] = [];
  for (let d = addDays(start, 1); d <= target; d = addDays(d, 1)) {
    if (dayOfWeekFor(d) === weighInDay || d.getTime() === target.getTime()) out.push({ date: dateToString(d), targetKg: at(d) });
  }
  return out;
}
