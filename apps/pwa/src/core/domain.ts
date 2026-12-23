import type { CloneDayResult, DayOfWeek, Habit, HabitGroup, HabitIcon, TodayWorkoutExercise, WeightGoal, WorkoutExerciseStatus } from '@/core/api/types';
import { addDays, capitalized, DAY_INFO, parseYmd, shortLabel, ymd } from '@/core/dates';
import { plural } from '@/core/format';

// Logic ported from the iPhone app's models and view models, kept pure so it
// can be tested without rendering.

export const HABIT_ICONS: { id: HabitIcon; label: string }[] = [
  { id: 'waterDrop', label: 'Water Drop' },
  { id: 'flame', label: 'Flame' },
  { id: 'dumbbell', label: 'Dumbbell' },
  { id: 'meditation', label: 'Meditation' },
  { id: 'book', label: 'Book' },
  { id: 'pill', label: 'Pill' },
];

export const HABIT_GROUPS: { id: HabitGroup; title: string }[] = [
  { id: 'daily', title: 'Daily' },
  { id: 'supplements', title: 'Supplements' },
  { id: 'health', title: 'Health' },
  { id: 'other', title: 'Other' },
];

export const REMIND_BEFORE_OPTIONS = [5, 10, 15, 30, 60];

export function remindBeforeLabel(minutes: number): string {
  return minutes < 60 ? `${minutes} minutes` : '1 hour';
}

/** "Water — 3.5 L" */
export function titleWithNote(habit: Habit): string {
  return habit.note ? `${habit.name} — ${habit.note}` : habit.name;
}

/** "EEE d MMM" upper-cased for a one-time habit's date. */
export function habitDateLabel(date?: string): string {
  const parsed = date ? parseYmd(date) : null;
  return parsed ? shortLabel(parsed).toUpperCase() : 'ONE TIME';
}

/** Dashboard row: "Daily @ 07:00", "MON, THU @ 07:00", "One time @ 07:00". */
export function scheduleLine(habit: Habit): string {
  switch (habit.repeat) {
    case 'daily':
      return `Daily @ ${habit.timeOfDay}`;
    case 'specificDays':
      return `${(habit.selectedDays ?? []).map((d) => DAY_INFO[d].abbr).join(', ')} @ ${habit.timeOfDay}`;
    case 'once':
      return `One time @ ${habit.timeOfDay}`;
  }
}

/** Habits list row: "DAILY @ 07:00", "MON, THU @ 07:00", "THU 26 NOV @ 07:00". */
export function scheduleLineCaps(habit: Habit): string {
  switch (habit.repeat) {
    case 'daily':
      return `DAILY @ ${habit.timeOfDay}`;
    case 'specificDays':
      return `${(habit.selectedDays ?? []).map((d) => DAY_INFO[d].abbr).join(', ')} @ ${habit.timeOfDay}`;
    case 'once':
      return `${habitDateLabel(habit.date)} @ ${habit.timeOfDay}`;
  }
}

export interface HabitSection {
  title: string;
  habits: Habit[];
}

/** Daily, Supplements, Health, Other (empty ones hidden), then One time. */
export function groupHabits(habits: Habit[]): HabitSection[] {
  const sections: HabitSection[] = HABIT_GROUPS.map((g) => ({
    title: g.title.toUpperCase(),
    habits: habits.filter((h) => h.repeat !== 'once' && (h.group ?? 'daily') === g.id),
  })).filter((s) => s.habits.length > 0);
  const oneTime = habits.filter((h) => h.repeat === 'once');
  if (oneTime.length > 0) sections.push({ title: 'ONE TIME', habits: oneTime });
  return sections;
}

/** The planner's message after "Clone from…". */
export function cloneMessage(result: CloneDayResult, source: DayOfWeek): string {
  const sourceName = capitalized(DAY_INFO[source].full);
  const targetName = capitalized(DAY_INFO[result.day].full);
  const was = (n: number) => (n === 1 ? 'was' : 'were');
  if (result.copied === 0 && result.skippedHidden === 0) {
    return result.skippedDuplicates > 0
      ? `Nothing to copy — ${targetName} already has all of ${sourceName}'s exercises.`
      : `Nothing to copy — ${sourceName} has no exercises.`;
  }
  const parts = [result.copied > 0 ? `Copied ${plural(result.copied, 'exercise')} from ${sourceName}` : `Nothing to copy from ${sourceName}`];
  if (result.skippedDuplicates > 0) parts.push(`${result.skippedDuplicates} already in ${targetName} ${was(result.skippedDuplicates)} skipped`);
  if (result.skippedHidden > 0) parts.push(`${plural(result.skippedHidden, 'hidden exercise')} ${was(result.skippedHidden)} skipped`);
  return parts.join(' · ');
}

export interface TrendPoint {
  date: string;
  weightKg: number;
}

/** The goal's target for each day of `[from, to]`, interpolated between the
 * start and the checkpoints (only for days the goal covers). */
export function goalTargetLine(goal: WeightGoal, from: Date, to: Date): TrendPoint[] {
  const anchors = [{ date: goal.startDate, targetKg: goal.startWeightKg }, ...goal.checkpoints]
    .map((c) => ({ at: parseYmd(c.date), kg: c.targetKg }))
    .filter((a): a is { at: Date; kg: number } => a.at !== null)
    .sort((a, b) => a.at.getTime() - b.at.getTime());
  if (anchors.length === 0) return [];
  const first = anchors[0].at;
  const last = anchors[anchors.length - 1].at;
  const out: TrendPoint[] = [];
  for (let day = from; day <= to; day = addDays(day, 1)) {
    if (day < first || day > last) continue;
    const next = anchors.findIndex((a) => a.at >= day);
    if (next < 0) continue;
    const b = anchors[next];
    const a = next > 0 ? anchors[next - 1] : b;
    const span = b.at.getTime() - a.at.getTime();
    const value = span === 0 ? b.kg : a.kg + ((b.kg - a.kg) * (day.getTime() - a.at.getTime())) / span;
    out.push({ date: ymd(day), weightKg: value });
  }
  return out;
}

/** "On track" / "0.6 kg behind" */
export function goalStatus(goal: WeightGoal | null): string | null {
  const onTrack = goal?.progress.onTrack;
  if (onTrack === null || onTrack === undefined) return null;
  if (onTrack) return 'On track';
  const behind = goal?.progress.behindKg ?? 0;
  return `${Number.isInteger(behind) ? behind : behind.toFixed(1)} kg behind`;
}

/** "72 days to 70 kg" / "Target date reached · 70 kg" */
export function goalDaysText(goal: WeightGoal | null): string | null {
  if (!goal) return null;
  const target = Number.isInteger(goal.targetWeightKg) ? String(goal.targetWeightKg) : goal.targetWeightKg.toFixed(1);
  return goal.progress.daysLeft > 0 ? `${goal.progress.daysLeft} days to ${target} kg` : `Target date reached · ${target} kg`;
}

/** Physical baseline: cut / bulk / maintenance badge text. */
export function weightGoalProtocol(currentKg: number, targetKg: number): 'CUT PROTOCOL' | 'BULK PROTOCOL' | 'MAINTENANCE' {
  if (targetKg < currentKg) return 'CUT PROTOCOL';
  if (targetKg > currentKg) return 'BULK PROTOCOL';
  return 'MAINTENANCE';
}

export const KG_PER_LB = 0.45359237;
export const CM_PER_INCH = 2.54;

/** "-2.5 KG (CUT PROTOCOL)" */
export function deltaText(currentKg: number, targetKg: number, metric: boolean): string {
  const deltaKg = targetKg - currentKg;
  const shown = metric ? deltaKg : deltaKg / KG_PER_LB;
  const sign = shown > 0 ? '+' : '';
  return `${sign}${shown.toFixed(1)} ${metric ? 'KG' : 'LBS'} (${weightGoalProtocol(currentKg, targetKg)})`;
}

/** Story 20-01 — an exercise's state, also for backends that predate `status`. */
export function exerciseStatus(exercise: TodayWorkoutExercise): WorkoutExerciseStatus {
  return exercise.status ?? (exercise.isDone ? 'done' : 'open');
}
