import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { addDays, dateToString, dayOfWeekFor, parseDateString, todayDateString } from '../habits/date.util';
import { DayOfWeek } from '../habits/schemas/habit.schema';
import { DietPlansRepository } from './diet-plans.repository';
import { PlanMealDto } from './dto/diet-plan.dto';
import { AddExtraDto, LogMealDto } from './dto/meal-log.dto';
import {
  DietDaySource,
  DietDaySummaryView,
  DietDayView,
  DietPlanView,
  ExtraLogView,
  LoggedItemView,
  MacroTotals,
  MealLogView,
  planView,
  PlanMealView,
  sortedMeals,
} from './dto/diet-day-response.dto';
import { normaliseFoodName, round1 } from './food-matching';
import { calculateItem, FoodsService } from './foods.service';
import { MealLogsRepository } from './meal-logs.repository';
import { LoggedFoodItem, MealLogDocument } from './schemas/meal-log.schema';
import { DietPlanDocument, DietPlanKind, PlanMeal } from './schemas/diet-plan.schema';

const MAX_RANGE_DAYS = 93;

interface Resolved {
  source: DietDaySource;
  meals: PlanMealView[];
}

@Injectable()
export class DietPlansService {
  constructor(
    private readonly repository: DietPlansRepository,
    private readonly mealLogs: MealLogsRepository,
    private readonly foods: FoodsService,
  ) {}

  /** Story 18-02 — the effective plan for any date (past, today or future),
   * with planned totals and the next day's prep notes. */
  async getDay(dateStr: string): Promise<DietDayView> {
    const date = parseDateString(dateStr);
    const next = addDays(date, 1);
    const plans = await this.loadFor([date, next]);
    const today = this.resolve(plans, date);
    const tomorrow = this.resolve(plans, next);
    const { logs, extras } = await this.logsFor(dateToString(date));
    const mealIds = new Set(today.meals.map((m) => m.id));
    return {
      date: dateToString(date),
      day: dayOfWeekFor(date),
      source: today.source,
      meals: today.meals,
      plannedTotals: plannedTotals(today.meals, logs),
      nextDayPrep: tomorrow.meals
        .filter((m) => m.prepNote)
        .map((m) => ({ time: m.time, mealName: m.name, prepNote: m.prepNote as string })),
      logs,
      extras,
      actualTotals: sumMacros([...logs.map((l) => l.totals), ...extras.map((e) => e.totals)]),
      loggedMealCount: logs.filter((l) => mealIds.has(l.mealId)).length,
    };
  }

  // MARK: Story 18-05 — logging today's food (today only, 409 otherwise).

  async logMeal(dateStr: string, mealId: string, dto: LogMealDto): Promise<DietDayView> {
    const date = this.assertToday(dateStr);
    const meal = (await this.effectiveMeals(date)).find((m) => m.id === mealId);
    if (!meal) throw new NotFoundException(`No meal ${mealId} in ${date}'s plan`);

    if (dto.kind === 'as_planned') {
      const option = meal.options.find((o) => o.label === dto.optionLabel);
      if (!option) throw new BadRequestException(`${meal.name} has no option "${dto.optionLabel}"`);
      await this.mealLogs.upsertMeal(date, mealId, {
        mealName: meal.name,
        mealTime: meal.time,
        kind: 'as_planned',
        optionLabel: option.label,
        planned: { kcal: option.kcal, protein: option.protein, carbs: option.carbs, fat: option.fat },
        items: [],
        rawText: null,
      });
    } else {
      await this.mealLogs.upsertMeal(date, mealId, {
        mealName: meal.name,
        mealTime: meal.time,
        kind: 'items',
        optionLabel: null,
        planned: null,
        items: toStoredItems(dto.items ?? []),
        rawText: dto.rawText?.trim() || null,
      });
    }
    return this.getDay(date);
  }

  async clearMealLog(dateStr: string, mealId: string): Promise<DietDayView> {
    const date = this.assertToday(dateStr);
    await this.mealLogs.deleteMeal(date, mealId);
    return this.getDay(date);
  }

  async addExtra(dateStr: string, dto: AddExtraDto): Promise<DietDayView> {
    const date = this.assertToday(dateStr);
    await this.mealLogs.addExtra(date, { items: toStoredItems(dto.items), rawText: dto.rawText?.trim() || null });
    return this.getDay(date);
  }

  async deleteExtra(dateStr: string, id: string): Promise<DietDayView> {
    const date = this.assertToday(dateStr);
    if (!(await this.mealLogs.deleteExtra(date, id))) throw new NotFoundException(`No extra ${id} on ${date}`);
    return this.getDay(date);
  }

  /** Story 18-03 — typed food names that match nothing, most frequent first. */
  async unknownFoods(): Promise<{ name: string; count: number; lastDate: string }[]> {
    const items = await this.mealLogs.allItems();
    const known = await this.foods.lookup(items.map((i) => i.food));
    const byKey = new Map<string, { name: string; count: number; lastDate: string }>();
    for (const item of items) {
      const key = normaliseFoodName(item.food);
      if (!key || known.has(key)) continue;
      const entry = byKey.get(key) ?? { name: item.food.trim(), count: 0, lastDate: item.date };
      entry.count++;
      if (item.date > entry.lastDate) entry.lastDate = item.date;
      byKey.set(key, entry);
    }
    return [...byKey.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }

  private assertToday(dateStr: string): string {
    const date = dateToString(parseDateString(dateStr));
    if (date !== todayDateString()) throw new ConflictException('Only today can be logged');
    return date;
  }

  private async effectiveMeals(date: string): Promise<PlanMealView[]> {
    const d = parseDateString(date);
    return this.resolve(await this.loadFor([d]), d).meals;
  }

  /** Logs for a date with item numbers computed from the food table now. */
  private async logsFor(date: string): Promise<{ logs: MealLogView[]; extras: ExtraLogView[] }> {
    const docs = await this.mealLogs.findForDate(date);
    if (docs.length === 0) return { logs: [], extras: [] };
    const foods = await this.foods.lookup(docs.flatMap((d) => d.items.map((i) => i.food)));
    const itemsOf = (doc: MealLogDocument): LoggedItemView[] =>
      doc.items.map((i) => {
        const input = i.unit ? { food: i.food, amount: i.amount, unit: i.unit } : { food: i.food, amount: i.amount };
        const calculated = calculateItem(input, foods.get(normaliseFoodName(i.food)));
        return {
          ...input,
          status: calculated.status,
          reason: calculated.reason,
          foodName: calculated.foodName,
          grams: calculated.grams,
          nutrients: calculated.nutrients,
        };
      });

    const logs: MealLogView[] = [];
    const extras: ExtraLogView[] = [];
    for (const doc of docs) {
      const items = itemsOf(doc);
      const totals = doc.kind === 'as_planned' && doc.planned ? macros(doc.planned) : sumMacros(items.map((i) => i.nutrients));
      if (doc.entryType === 'extra') {
        extras.push({ id: doc._id.toString(), items, rawText: doc.rawText ?? null, totals });
      } else {
        logs.push({
          mealId: doc.mealId as string,
          mealName: doc.mealName ?? '',
          mealTime: doc.mealTime ?? '',
          kind: doc.kind,
          optionLabel: doc.optionLabel ?? null,
          items,
          rawText: doc.rawText ?? null,
          totals,
        });
      }
    }
    return { logs, extras };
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

/** The first option of each meal — what the day is planned around — or,
 * for a meal logged as planned (18-05), the option actually eaten. */
export function plannedTotals(meals: PlanMealView[], logs: MealLogView[] = []): MacroTotals {
  const t = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  for (const m of meals) {
    const logged = logs.find((l) => l.mealId === m.id && l.kind === 'as_planned');
    const o = (logged && m.options.find((x) => x.label === logged.optionLabel)) ?? m.options[0];
    if (!o) continue;
    t.kcal += o.kcal;
    t.protein += o.protein;
    t.carbs += o.carbs;
    t.fat += o.fat;
  }
  return { kcal: round1(t.kcal), protein: round1(t.protein), carbs: round1(t.carbs), fat: round1(t.fat) };
}

function toStoredItems(items: { food: string; amount: number; unit?: string }[]): LoggedFoodItem[] {
  return items.map((i) => ({ food: i.food.trim(), amount: i.amount, unit: i.unit?.trim() || null }));
}

function macros(m: MacroTotals): MacroTotals {
  return { kcal: round1(m.kcal), protein: round1(m.protein), carbs: round1(m.carbs), fat: round1(m.fat) };
}

function sumMacros(list: (MacroTotals | undefined)[]): MacroTotals {
  const t = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  for (const m of list) {
    if (!m) continue;
    t.kcal += m.kcal;
    t.protein += m.protein;
    t.carbs += m.carbs;
    t.fat += m.fat;
  }
  return macros(t);
}
