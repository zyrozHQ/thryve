import type { Habit, WeightGoal } from '@/core/api/types';
import { dayOfWeekFor, dietDateTitle, parseYmd, shortLabel, weekDates, ymd } from '@/core/dates';
import {
  cloneMessage,
  deltaText,
  goalDaysText,
  goalStatus,
  goalTargetLine,
  groupHabits,
  scheduleLine,
  scheduleLineCaps,
  titleWithNote,
} from '@/core/domain';
import { formatChange, oneDecimal, trimNumber } from '@/core/format';

const habit = (overrides: Partial<Habit> = {}): Habit => ({
  id: 'h1',
  name: 'Water',
  icon: 'waterDrop',
  repeat: 'daily',
  timeOfDay: '07:00',
  remindersEnabled: false,
  remindBeforeMinutes: 10,
  streak: 3,
  ...overrides,
});

describe('dates', () => {
  it('formats and parses calendar days', () => {
    expect(ymd(new Date(2026, 10, 26))).toBe('2026-11-26');
    expect(parseYmd('2026-11-26')?.getDate()).toBe(26);
    expect(parseYmd('2026-02-30')).toBeNull();
    expect(shortLabel(new Date(2026, 10, 26))).toBe('Thu 26 Nov');
    expect(dayOfWeekFor(new Date(2026, 10, 26))).toBe('thu');
  });

  it('lists the week Monday first', () => {
    const week = weekDates(new Date(2026, 10, 26));
    expect(week.map(ymd)).toEqual(['2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28', '2026-11-29']);
    expect(weekDates(new Date(2026, 10, 29)).map(ymd)[0]).toBe('2026-11-23');
  });

  it('titles the diet date relative to today', () => {
    const today = new Date(2026, 10, 26);
    expect(dietDateTitle(new Date(2026, 10, 26), today)).toBe('Today, Thu 26 Nov');
    expect(dietDateTitle(new Date(2026, 10, 27), today)).toBe('Tomorrow, Fri 27 Nov');
    expect(dietDateTitle(new Date(2026, 10, 25), today)).toBe('Yesterday, Wed 25 Nov');
    expect(dietDateTitle(new Date(2026, 10, 30), today)).toBe('Mon 30 Nov');
  });
});

describe('habits', () => {
  it('writes schedule lines like the iPhone', () => {
    expect(scheduleLine(habit())).toBe('Daily @ 07:00');
    expect(scheduleLine(habit({ repeat: 'specificDays', selectedDays: ['mon', 'thu'] }))).toBe('MON, THU @ 07:00');
    expect(scheduleLine(habit({ repeat: 'once', date: '2026-12-05' }))).toBe('One time @ 07:00');
    expect(scheduleLineCaps(habit())).toBe('DAILY @ 07:00');
    expect(scheduleLineCaps(habit({ repeat: 'once', date: '2026-12-05' }))).toBe('SAT 5 DEC @ 07:00');
    expect(titleWithNote(habit({ note: '3.5 L' }))).toBe('Water — 3.5 L');
  });

  it('groups habits Daily, Supplements, Health, Other, then One time', () => {
    const sections = groupHabits([
      habit({ id: 'a', group: 'supplements' }),
      habit({ id: 'b' }),
      habit({ id: 'c', repeat: 'once', date: '2026-12-05', group: 'health' }),
      habit({ id: 'd', group: 'health' }),
    ]);
    expect(sections.map((s) => [s.title, s.habits.map((h) => h.id)])).toEqual([
      ['DAILY', ['b']],
      ['SUPPLEMENTS', ['a']],
      ['HEALTH', ['d']],
      ['ONE TIME', ['c']],
    ]);
  });
});

describe('planner', () => {
  it('explains a clone result', () => {
    const base = { day: 'tue' as const, exercises: [], copied: 0, skippedDuplicates: 0, skippedHidden: 0 };
    expect(cloneMessage(base, 'mon')).toBe('Nothing to copy — Monday has no exercises.');
    expect(cloneMessage({ ...base, skippedDuplicates: 2 }, 'mon')).toBe("Nothing to copy — Tuesday already has all of Monday's exercises.");
    expect(cloneMessage({ ...base, copied: 3, skippedDuplicates: 1, skippedHidden: 2 }, 'mon')).toBe(
      'Copied 3 exercises from Monday · 1 already in Tuesday was skipped · 2 hidden exercises were skipped',
    );
  });
});

describe('weight', () => {
  const goal: WeightGoal = {
    startDate: '2026-11-25',
    startWeightKg: 110,
    targetDate: '2027-02-12',
    targetWeightKg: 98,
    weighInDay: 'wed',
    checkpoints: [
      { date: '2026-12-02', targetKg: 108.9 },
      { date: '2027-02-12', targetKg: 98 },
    ],
    progress: { latestWeighIn: { date: '2026-12-02', weightKg: 109.5 }, checkpoint: { date: '2026-12-02', targetKg: 108.9 }, onTrack: false, behindKg: 0.6, daysLeft: 79 },
  };

  it('interpolates the goal line over the visible days it covers', () => {
    const line = goalTargetLine(goal, new Date(2026, 10, 24), new Date(2026, 10, 28));
    expect(line.map((p) => p.date)).toEqual(['2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28']);
    expect(line[0].weightKg).toBe(110);
    expect(line[1].weightKg).toBeCloseTo(110 - 1.1 / 7, 5);
  });

  it('writes the status and days left', () => {
    expect(goalStatus(goal)).toBe('0.6 kg behind');
    expect(goalStatus({ ...goal, progress: { ...goal.progress, onTrack: true } })).toBe('On track');
    expect(goalStatus({ ...goal, progress: { ...goal.progress, onTrack: null } })).toBeNull();
    expect(goalDaysText(goal)).toBe('79 days to 98 kg');
    expect(goalDaysText({ ...goal, progress: { ...goal.progress, daysLeft: 0 } })).toBe('Target date reached · 98 kg');
  });

  it('formats numbers like the iPhone', () => {
    expect(trimNumber(60)).toBe('60');
    expect(trimNumber(62.5)).toBe('62.5');
    expect(oneDecimal(108.94)).toBe('108.9');
    expect(formatChange(-0.62)).toBe('−0.6 kg');
    expect(formatChange(0.01)).toBe('± 0 kg');
    expect(deltaText(78.5, 74, true)).toBe('-4.5 KG (CUT PROTOCOL)');
  });
});

describe('appHeight', () => {
  it('uses the screen height for the installed app and leaves a browser tab alone', async () => {
    const { appHeight } = await import('@/core/viewport');
    expect(appHeight({ standalone: true, screenHeight: 852, innerHeight: 798 })).toBe(852);
    expect(appHeight({ standalone: true, screenHeight: 852, innerHeight: 852 })).toBe(852);
    expect(appHeight({ standalone: false, screenHeight: 852, innerHeight: 740 })).toBeNull();
  });
});
