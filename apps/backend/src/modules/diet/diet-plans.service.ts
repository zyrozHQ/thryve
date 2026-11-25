import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { addDays, dateToString, dayOfWeekFor, parseDateString } from '../habits/date.util';
import { DayOfWeek } from '../habits/schemas/habit.schema';
import { DietPlansRepository } from './diet-plans.repository';
import { PlanMealDto } from './dto/diet-plan.dto';
import {
  DietDaySource,
  DietDaySummaryView,
  DietDayView,
  DietPlanView,
  MacroTotals,
  planView,
  PlanMealView,
  sortedMeals,
} from './dto/diet-day-response.dto';
import { round1 } from './food-matching';
import { DietPlanDocument, DietPlanKind, PlanMeal } from './schemas/diet-plan.schema';

const MAX_RANGE_DAYS = 93;

interface Resolved {
  source: DietDaySource;
  meals: PlanMealView[];
}

@Injectable()
export class DietPlansService {
  constructor(private readonly repository: DietPlansRepository) {}

  /** Story 18-02 — the effective plan for any date (past, today or future),
   * with planned totals and the next day's prep notes. */
  async getDay(dateStr: string): Promise<DietDayView> {
    const date = parseDateString(dateStr);
    const next = addDays(date, 1);
    const plans = await this.loadFor([date, next]);
    const today = this.resolve(plans, date);
    const tomorrow = this.resolve(plans, next);
    return {
      date: dateToString(date),
      day: dayOfWeekFor(date),
      source: today.source,
      meals: today.meals,
      plannedTotals: plannedTotals(today.meals),
      nextDayPrep: tomorrow.meals
        .filter((m) => m.prepNote)
        .map((m) => ({ time: m.time, mealName: m.name, prepNote: m.prepNote as string })),
    };
  }

  /** Story 18-02 — every date from `from` to `to` (inclusive, ≤ 93 days). */
  async getRange(fromStr: string, toStr: string): Promise<DietDaySummaryView[]> {
    const from = parseDateString(fromStr);
    const to = parseDateString(toStr);
    const days = Math.round((to.getTime() - from.getTime()) / 86_400_000) + 1;
    if (days < 1) throw new BadRequestException('to must be on or after from');
    if (days > MAX_RANGE_DAYS) throw new BadRequestException(`A range can cover at most ${MAX_RANGE_DAYS} days`);

    const dates = Array.from({ length: days }, (_, i) => addDays(from, i));
    const plans = await this.loadFor(dates);
    return dates.map((date) => {
      const r = this.resolve(plans, date);
      return { date: dateToString(date), day: dayOfWeekFor(date), source: r.source, mealCount: r.meals.length, plannedTotals: plannedTotals(r.meals) };
    });
  }

  async listPlans(): Promise<{ default: DietPlanView | null; weekdays: DietPlanView[]; dates: DietPlanView[] }> {
    const docs = await this.repository.findAll();
    const order = Object.values(DayOfWeek) as string[];
    return {
      default: docs.find((d) => d.kind === 'default') ? planView(docs.find((d) => d.kind === 'default') as DietPlanDocument) : null,
      weekdays: docs
        .filter((d) => d.kind === 'weekday')
        .sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key))
        .map(planView),
      dates: docs.filter((d) => d.kind === 'date').map(planView),
    };
  }

  async setDefault(meals: PlanMealDto[]): Promise<DietPlanView> {
    return this.save('default', 'default', meals);
  }

  async setWeekday(day: DayOfWeek, meals: PlanMealDto[]): Promise<DietPlanView> {
    return this.save('weekday', day, meals);
  }

  async setDate(dateStr: string, meals: PlanMealDto[]): Promise<DietPlanView> {
    return this.save('date', dateToString(parseDateString(dateStr)), meals);
  }

  async deleteWeekday(day: DayOfWeek): Promise<void> {
    if (!(await this.repository.delete('weekday', day))) throw new NotFoundException(`No diet plan for ${day}`);
  }

  async deleteDate(dateStr: string): Promise<void> {
    const key = dateToString(parseDateString(dateStr));
    if (!(await this.repository.delete('date', key))) throw new NotFoundException(`No diet plan for ${key}`);
  }

  async getRules(): Promise<{ rules: string[] }> {
    return { rules: await this.repository.getRules() };
  }

  async setRules(rules: string[]): Promise<{ rules: string[] }> {
    return { rules: await this.repository.setRules(rules.map((r) => r.trim())) };
  }

  private async save(kind: DietPlanKind, key: string, meals: PlanMealDto[]): Promise<DietPlanView> {
    const times = meals.map((m) => m.time);
    if (new Set(times).size !== times.length) throw new BadRequestException('Two meals cannot share the same time');

    const docs: Partial<PlanMeal>[] = meals.map((m) => ({
      _id: m.id ? new Types.ObjectId(m.id) : new Types.ObjectId(),
      time: m.time,
      name: m.name.trim(),
      options: m.options.map((o) => ({ ...o, label: o.label.trim(), description: o.description.trim() })),
      prepNote: m.prepNote?.trim() ? m.prepNote.trim() : null,
    }));
    return planView(await this.repository.upsert(kind, key, docs));
  }

  private async loadFor(dates: Date[]): Promise<DietPlanDocument[]> {
    const weekdays = [...new Set(dates.map((d) => dayOfWeekFor(d)))];
    return this.repository.findForKeys(weekdays, dates.map(dateToString));
  }

  private resolve(plans: DietPlanDocument[], date: Date): Resolved {
    const byDate = plans.find((p) => p.kind === 'date' && p.key === dateToString(date));
    if (byDate) return { source: 'date', meals: sortedMeals(byDate.meals) };
    const byWeekday = plans.find((p) => p.kind === 'weekday' && p.key === dayOfWeekFor(date));
    if (byWeekday) return { source: 'weekday', meals: sortedMeals(byWeekday.meals) };
    const byDefault = plans.find((p) => p.kind === 'default');
    if (byDefault) return { source: 'default', meals: sortedMeals(byDefault.meals) };
    return { source: 'none', meals: [] };
  }
}

/** The first option of each meal — what the day is planned around. 18-05
 * replaces a logged meal's numbers with the option actually eaten. */
export function plannedTotals(meals: PlanMealView[]): MacroTotals {
  const t = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  for (const m of meals) {
    const o = m.options[0];
    if (!o) continue;
    t.kcal += o.kcal;
    t.protein += o.protein;
    t.carbs += o.carbs;
    t.fat += o.fat;
  }
  return { kcal: round1(t.kcal), protein: round1(t.protein), carbs: round1(t.carbs), fat: round1(t.fat) };
}
