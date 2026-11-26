import { addDays, dateToString, dayOfWeekFor, startOfDay } from '../habits/date.util';
import { DayOfWeek, HabitRepeat } from '../habits/schemas/habit.schema';

/**
 * PWA — the reminders the iPhone schedules as local notifications, worked out
 * on the server so the PWA can get them as Web Push. Pure: the dispatcher
 * passes in the data and a window `(from, to]`, and gets back every reminder
 * whose fire time falls inside it. Texts match the iPhone's.
 */

export interface ReminderHabit {
  id: string;
  name: string;
  repeat: HabitRepeat;
  selectedDays?: DayOfWeek[];
  date?: string;
  timeOfDay: string;
  remindersEnabled: boolean;
  remindBeforeMinutes: number;
}

export interface ReminderMealDay {
  date: string;
  meals: { id: string; time: string; name: string; options: { description: string }[] }[];
}

export interface ReminderInput {
  from: Date;
  to: Date;
  habits: ReminderHabit[];
  /** `${habitId}|${date}` for every habit done on that date. */
  done: Set<string>;
  weighInDay: DayOfWeek | null;
  mealDays: ReminderMealDay[];
}

export type ReminderKind = 'habit' | 'weighin' | 'meal';

export interface Reminder {
  /** Unique per reminder occurrence — used to send it only once. */
  key: string;
  kind: ReminderKind;
  title: string;
  body: string;
  /** The PWA route a tap opens. */
  url: string;
  fireAt: Date;
}

export const MEAL_MINUTES_BEFORE = 10;
const WEIGH_IN_TIME = '06:30';

function atTime(day: Date, time: string): Date {
  const [hh, mm] = time.split(':').map(Number);
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), hh, mm);
}

function isDueOn(habit: ReminderHabit, day: Date): boolean {
  switch (habit.repeat) {
    case HabitRepeat.Daily:
      return true;
    case HabitRepeat.SpecificDays:
      return (habit.selectedDays ?? []).includes(dayOfWeekFor(day));
    case HabitRepeat.Once:
      return habit.date === dateToString(day);
  }
}

/** Every calendar day from the window's first day to the day after its last
 * (a reminder can fire the evening before its habit's day). */
function daysCovering(from: Date, to: Date): Date[] {
  const out: Date[] = [];
  for (let d = startOfDay(from); d <= addDays(startOfDay(to), 1); d = addDays(d, 1)) out.push(d);
  return out;
}

export function dueReminders(input: ReminderInput): Reminder[] {
  const { from, to } = input;
  const inWindow = (t: Date) => t > from && t <= to;
  const out: Reminder[] = [];

  for (const day of daysCovering(from, to)) {
    const date = dateToString(day);

    for (const habit of input.habits) {
      if (!habit.remindersEnabled || !isDueOn(habit, day) || input.done.has(`${habit.id}|${date}`)) continue;
      const fireAt = new Date(atTime(day, habit.timeOfDay).getTime() - habit.remindBeforeMinutes * 60_000);
      if (!inWindow(fireAt)) continue;
      out.push({ key: `habit:${habit.id}:${date}`, kind: 'habit', title: habit.name, body: `Coming up at ${habit.timeOfDay}`, url: '/habits', fireAt });
    }

    if (input.weighInDay && dayOfWeekFor(day) === input.weighInDay) {
      const fireAt = atTime(day, WEIGH_IN_TIME);
      if (inWindow(fireAt)) {
        out.push({
          key: `weighin:${date}`,
          kind: 'weighin',
          title: 'Weigh in',
          body: 'Before food or water, after the toilet, on the same scale.',
          url: '/weight',
          fireAt,
        });
      }
    }
  }

  for (const mealDay of input.mealDays) {
    const [y, m, d] = mealDay.date.split('-').map(Number);
    const day = new Date(y, m - 1, d);
    for (const meal of mealDay.meals) {
      const fireAt = new Date(atTime(day, meal.time).getTime() - MEAL_MINUTES_BEFORE * 60_000);
      if (!inWindow(fireAt)) continue;
      out.push({
        key: `meal:${mealDay.date}:${meal.id}`,
        kind: 'meal',
        title: `${meal.name} at ${meal.time}`,
        body: meal.options.map((o) => o.description).join(' — or '),
        url: '/diet',
        fireAt,
      });
    }
  }

  return out.sort((a, b) => a.fireAt.getTime() - b.fireAt.getTime());
}
