import { DayOfWeek, HabitRepeat } from '../habits/schemas/habit.schema';
import { dueReminders, ReminderHabit } from './push-reminders';

/** PWA — which reminders fall inside a dispatch window `(from, to]`. */
const at = (date: string, time: string) => {
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  return new Date(y, m - 1, d, hh, mm);
};

const habit = (overrides: Partial<ReminderHabit> = {}): ReminderHabit => ({
  id: 'h1',
  name: 'Water',
  repeat: HabitRepeat.Daily,
  timeOfDay: '09:00',
  remindersEnabled: true,
  remindBeforeMinutes: 10,
  ...overrides,
});

const base = { habits: [], done: new Set<string>(), weighInDay: null, mealDays: [] };

describe('dueReminders', () => {
  it('fires a habit remindBeforeMinutes before its time, with the iPhone text', () => {
    const out = dueReminders({ ...base, habits: [habit()], from: at('2026-11-26', '08:45'), to: at('2026-11-26', '08:50') });
    expect(out).toEqual([
      expect.objectContaining({ key: 'habit:h1:2026-11-26', kind: 'habit', title: 'Water', body: 'Coming up at 09:00', url: '/habits' }),
    ]);
    expect(out[0].fireAt).toEqual(at('2026-11-26', '08:50'));
  });

  it('ignores fire times outside the window, and the window start itself', () => {
    expect(dueReminders({ ...base, habits: [habit()], from: at('2026-11-26', '08:50'), to: at('2026-11-26', '08:55') })).toEqual([]);
    expect(dueReminders({ ...base, habits: [habit()], from: at('2026-11-26', '08:30'), to: at('2026-11-26', '08:49') })).toEqual([]);
  });

  it('skips habits without reminders, done habits and days the habit is not due', () => {
    const window = { from: at('2026-11-26', '08:45'), to: at('2026-11-26', '08:50') }; // a Thursday
    expect(dueReminders({ ...base, ...window, habits: [habit({ remindersEnabled: false })] })).toEqual([]);
    expect(dueReminders({ ...base, ...window, habits: [habit()], done: new Set(['h1|2026-11-26']) })).toEqual([]);
    const specific = (days: DayOfWeek[]) => habit({ repeat: HabitRepeat.SpecificDays, selectedDays: days });
    expect(dueReminders({ ...base, ...window, habits: [specific([DayOfWeek.Mon])] })).toEqual([]);
    expect(dueReminders({ ...base, ...window, habits: [specific([DayOfWeek.Thu])] })).toHaveLength(1);
    const once = (date: string) => habit({ repeat: HabitRepeat.Once, date });
    expect(dueReminders({ ...base, ...window, habits: [once('2026-11-27')] })).toEqual([]);
    expect(dueReminders({ ...base, ...window, habits: [once('2026-11-26')] })).toHaveLength(1);
  });

  it("fires the evening before for a habit just after midnight, keyed to the habit's day", () => {
    const out = dueReminders({
      ...base,
      habits: [habit({ timeOfDay: '00:05' })],
      from: at('2026-11-26', '23:50'),
      to: at('2026-11-26', '23:56'),
    });
    expect(out.map((r) => r.key)).toEqual(['habit:h1:2026-11-27']);
  });

  it('fires the weigh-in reminder at 06:30 on the weigh-in day', () => {
    const window = { from: at('2026-12-02', '06:29'), to: at('2026-12-02', '06:30') }; // a Wednesday
    expect(dueReminders({ ...base, ...window, weighInDay: DayOfWeek.Wed })).toEqual([
      expect.objectContaining({
        key: 'weighin:2026-12-02',
        kind: 'weighin',
        title: 'Weigh in',
        body: 'Before food or water, after the toilet, on the same scale.',
        url: '/weight',
      }),
    ]);
    expect(dueReminders({ ...base, ...window, weighInDay: DayOfWeek.Thu })).toEqual([]);
  });

  it('fires meal reminders 10 minutes before each meal', () => {
    const mealDays = [
      {
        date: '2026-11-26',
        meals: [
          { id: 'm1', time: '08:00', name: 'Breakfast', options: [{ description: '2 pesarattu' }, { description: '3 eggs' }] },
          { id: 'm2', time: '13:30', name: 'Lunch', options: [{ description: 'Rice and dal' }] },
        ],
      },
    ];
    const out = dueReminders({ ...base, mealDays, from: at('2026-11-26', '07:45'), to: at('2026-11-26', '07:50') });
    expect(out).toEqual([
      expect.objectContaining({
        key: 'meal:2026-11-26:m1',
        kind: 'meal',
        title: 'Breakfast at 08:00',
        body: '2 pesarattu — or 3 eggs',
        url: '/diet',
      }),
    ]);
  });
});
