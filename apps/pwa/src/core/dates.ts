import { DAYS, type DayOfWeek } from '@/core/api/types';

// Calendar-day helpers in the device's local time zone, like the iPhone app's
// `yyyy-MM-dd` DateFormatters.

const pad = (n: number) => String(n).padStart(2, '0');

export function ymd(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseYmd(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return ymd(date) === value ? date : null;
}

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

export function todayYmd(now = new Date()): string {
  return ymd(now);
}

export function isSameDay(a: Date, b: Date): boolean {
  return ymd(a) === ymd(b);
}

/** mon..sun for a date (JS weeks start on Sunday). */
export function dayOfWeekFor(date: Date): DayOfWeek {
  return DAYS[(date.getDay() + 6) % 7];
}

/** The 7 dates of the week containing `date`, Monday first. */
export function weekDates(date = new Date()): Date[] {
  const start = addDays(startOfDay(date), -((date.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

const WEEKDAY_SHORT = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const WEEKDAY_TITLE = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAY_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const DAY_INFO: Record<DayOfWeek, { short: string; abbr: string; full: string }> = {
  mon: { short: 'M', abbr: 'MON', full: 'MONDAY' },
  tue: { short: 'T', abbr: 'TUE', full: 'TUESDAY' },
  wed: { short: 'W', abbr: 'WED', full: 'WEDNESDAY' },
  thu: { short: 'T', abbr: 'THU', full: 'THURSDAY' },
  fri: { short: 'F', abbr: 'FRI', full: 'FRIDAY' },
  sat: { short: 'S', abbr: 'SAT', full: 'SATURDAY' },
  sun: { short: 'S', abbr: 'SUN', full: 'SUNDAY' },
};

export function capitalized(upper: string): string {
  return upper.charAt(0) + upper.slice(1).toLowerCase();
}

export function weekdayShort(date: Date): string {
  return WEEKDAY_SHORT[date.getDay()];
}

/** "EEE d MMM" — e.g. "Thu 26 Nov" (date plans, one-time habits). */
export function shortLabel(date: Date): string {
  return `${WEEKDAY_TITLE[date.getDay()]} ${date.getDate()} ${MONTH_SHORT[date.getMonth()]}`;
}

/** "Thursday, Nov 26" */
export function longLabel(date: Date): string {
  return `${WEEKDAY_LONG[date.getDay()]}, ${MONTH_SHORT[date.getMonth()]} ${date.getDate()}`;
}

/** "Thu, Nov 26, 2026" — weight history rows. */
export function historyLabel(date: Date): string {
  return `${WEEKDAY_TITLE[date.getDay()]}, ${MONTH_SHORT[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

/** "Week of November 23" */
export function weekOfLabel(date: Date): string {
  return `Week of ${MONTH_LONG[date.getMonth()]} ${date.getDate()}`;
}

/** Diet tab title: "Today, Thu 26 Nov" / "Tomorrow, …" / "Yesterday, …" / "Mon 30 Nov". */
export function dietDateTitle(date: Date, today = startOfDay(new Date())): string {
  const formatted = shortLabel(date);
  const offset = Math.round((startOfDay(date).getTime() - today.getTime()) / 86_400_000);
  if (offset === 0) return `Today, ${formatted}`;
  if (offset === 1) return `Tomorrow, ${formatted}`;
  if (offset === -1) return `Yesterday, ${formatted}`;
  return formatted;
}

export function weekdayLong(date: Date): string {
  return WEEKDAY_LONG[date.getDay()];
}

/** "HH:mm" of now, for the habit form's default time. */
export function hhmm(date: Date): string {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
