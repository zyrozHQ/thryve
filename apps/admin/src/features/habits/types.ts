/** Story 19-02 — the app's habit API shapes (`/api/habits`). */
export type HabitRepeat = 'daily' | 'specificDays' | 'once';
export type HabitGroup = 'daily' | 'supplements' | 'health' | 'other';
export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export interface Habit {
  id: string;
  name: string;
  icon: string;
  repeat: HabitRepeat;
  selectedDays?: DayKey[];
  date?: string;
  timeOfDay: string;
  remindersEnabled: boolean;
  remindBeforeMinutes: number;
  note: string | null;
  group: HabitGroup;
  streak: number;
  /** Story 19-06 — ticked from Apple Health steps on the iPhone. */
  healthLink?: { metric: 'steps'; target: number };
}

export interface HabitInput {
  name: string;
  icon: string;
  repeat: HabitRepeat;
  selectedDays?: DayKey[];
  date?: string;
  timeOfDay: string;
  remindersEnabled: boolean;
  remindBeforeMinutes: number;
  note: string;
  group: HabitGroup;
  /** Story 19-06 — `null` removes the link. */
  healthLink?: { metric: 'steps'; target: number } | null;
}

export interface HabitHistoryDay {
  date: string;
  status: 'done' | 'missed' | 'pending' | 'not_due';
}

export const GROUPS: { key: HabitGroup; label: string }[] = [
  { key: 'daily', label: 'Daily' },
  { key: 'supplements', label: 'Supplements' },
  { key: 'health', label: 'Health' },
  { key: 'other', label: 'Other' },
];

export const DAYS: { key: DayKey; label: string }[] = [
  { key: 'mon', label: 'Mon' },
  { key: 'tue', label: 'Tue' },
  { key: 'wed', label: 'Wed' },
  { key: 'thu', label: 'Thu' },
  { key: 'fri', label: 'Fri' },
  { key: 'sat', label: 'Sat' },
  { key: 'sun', label: 'Sun' },
];

export const ICONS = ['waterDrop', 'flame', 'dumbbell', 'meditation', 'book', 'pill'];
export const REMIND_BEFORE = [5, 10, 15, 30, 60];

/** "Daily · 13:30 · reminder 10 min before" */
export function scheduleLine(h: Habit): string {
  const when =
    h.repeat === 'daily'
      ? 'Daily'
      : h.repeat === 'once'
        ? `One time · ${h.date ?? ''}`
        : DAYS.filter((d) => h.selectedDays?.includes(d.key)).map((d) => d.label).join(', ');
  return `${when} · ${h.timeOfDay}${h.remindersEnabled ? ` · reminder ${h.remindBeforeMinutes} min before` : ''}`;
}
