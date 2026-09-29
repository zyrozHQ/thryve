import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/mongoose';
import { ApiSuccess } from '@shared-types';
import { Connection, Types } from 'mongoose';
import request from 'supertest';
import { e2eMongoUri } from './support/e2e-mongo-uri';

interface SweepData {
  sweptDates: string[];
}

function daysAgo(n: number): Date {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - n);
  return d;
}

function dateNDaysAgo(n: number): string {
  const d = daysAgo(n);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Catch-up habit sweep — on Render's free plan the server sleeps, so the
 * in-process midnight `@Cron` usually never fires. The app's splash screen
 * calls `POST /api/habits/sweep` on launch; it writes a `Missed` entry for
 * every due-but-unchecked habit on every day since the last sweep, up to
 * yesterday, then remembers how far it got.
 */
describe('Habit catch-up sweep (e2e)', () => {
  let app: INestApplication;
  let connection: Connection;

  beforeAll(async () => {
    // See health.e2e-spec.ts for why env vars must be set — and AppModule
    // imported — dynamically, before any static top-level import runs.
    process.env.NODE_ENV = 'test';
    process.env.MONGODB_URI = e2eMongoUri('thryve_test_habit_sweep');

    const { AppModule } = await import('../src/app.module');
    const { configureApp } = await import('../src/core/bootstrap');

    const moduleFixture = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    connection = app.get<Connection>(getConnectionToken());
    await connection.asPromise();
  });

  afterAll(async () => {
    await app.close();
  });

  afterEach(async () => {
    await connection.collection('habits').deleteMany({});
    await connection.collection('habit_completions').deleteMany({});
    await connection.collection('sweep_state').deleteMany({});
  });

  async function insertHabit(fields: { createdDaysAgo: number; repeat?: 'daily' | 'specificDays'; selectedDays?: string[] }): Promise<Types.ObjectId> {
    const result = await connection.collection('habits').insertOne({
      name: 'Drink water',
      icon: 'waterDrop',
      repeat: fields.repeat ?? 'daily',
      ...(fields.selectedDays ? { selectedDays: fields.selectedDays } : {}),
      timeOfDay: '08:00',
      remindersEnabled: false,
      remindBeforeMinutes: 10,
      createdAt: daysAgo(fields.createdDaysAgo),
      updatedAt: daysAgo(fields.createdDaysAgo),
    });
    return result.insertedId;
  }

  async function statusesFor(habitId: Types.ObjectId): Promise<Record<string, string>> {
    const docs = await connection.collection('habit_completions').find({ habitId }).toArray();
    return Object.fromEntries(docs.map((doc) => [doc.date as string, doc.status as string]));
  }

  function sweep() {
    return request(app.getHttpServer()).post('/api/habits/sweep').expect(200);
  }

  // First ever sweep: every day from the habit's creation through
  // yesterday — never today (it isn't over yet).
  it('marks every unchecked due day from creation through yesterday as missed', async () => {
    const habitId = await insertHabit({ createdDaysAgo: 3 });

    const res = await sweep();

    expect((res.body as ApiSuccess<SweepData>).data.sweptDates).toEqual([dateNDaysAgo(3), dateNDaysAgo(2), dateNDaysAgo(1)]);
    expect(await statusesFor(habitId)).toEqual({
      [dateNDaysAgo(3)]: 'missed',
      [dateNDaysAgo(2)]: 'missed',
      [dateNDaysAgo(1)]: 'missed',
    });
  });

  it('never touches a day that was checked off', async () => {
    const habitId = await insertHabit({ createdDaysAgo: 2 });
    await connection.collection('habit_completions').insertOne({ habitId, date: dateNDaysAgo(2), status: 'done' });

    await sweep();

    expect(await statusesFor(habitId)).toEqual({ [dateNDaysAgo(2)]: 'done', [dateNDaysAgo(1)]: 'missed' });
  });

  // A catch-up spans several days, so each day only counts habits that
  // already existed by the end of it.
  it('skips days before a habit existed', async () => {
    await insertHabit({ createdDaysAgo: 5 });
    const newer = await insertHabit({ createdDaysAgo: 1 });

    await sweep();

    expect(await statusesFor(newer)).toEqual({ [dateNDaysAgo(1)]: 'missed' });
  });

  it('only sweeps a Specific Days habit on its selected weekdays', async () => {
    const weekdayTwoDaysAgo = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][daysAgo(2).getDay()];
    const habitId = await insertHabit({ createdDaysAgo: 3, repeat: 'specificDays', selectedDays: [weekdayTwoDaysAgo] });

    await sweep();

    expect(await statusesFor(habitId)).toEqual({ [dateNDaysAgo(2)]: 'missed' });
  });

  // It remembers how far it got: a second call has nothing left to do.
  it('does nothing on a second call the same day', async () => {
    const habitId = await insertHabit({ createdDaysAgo: 2 });
    await sweep();

    const res = await sweep();

    expect((res.body as ApiSuccess<SweepData>).data.sweptDates).toEqual([]);
    expect(Object.keys(await statusesFor(habitId))).toHaveLength(2);
  });

  it('resumes from the day after the last sweep', async () => {
    const habitId = await insertHabit({ createdDaysAgo: 4 });
    await connection.collection('sweep_state').insertOne({ key: 'habits', lastSweptDate: dateNDaysAgo(2) });

    const res = await sweep();

    expect((res.body as ApiSuccess<SweepData>).data.sweptDates).toEqual([dateNDaysAgo(1)]);
    expect(await statusesFor(habitId)).toEqual({ [dateNDaysAgo(1)]: 'missed' });
  });

  // Bounded, so a long-idle first run can't do unbounded work.
  it('looks back at most 90 days', async () => {
    await insertHabit({ createdDaysAgo: 200 });

    const res = await sweep();
    const swept = (res.body as ApiSuccess<SweepData>).data.sweptDates;

    expect(swept).toHaveLength(90);
    expect(swept[0]).toBe(dateNDaysAgo(90));
    expect(swept[swept.length - 1]).toBe(dateNDaysAgo(1));
  });

  it('has nothing to sweep with no habits', async () => {
    const res = await sweep();
    expect((res.body as ApiSuccess<SweepData>).data.sweptDates).toEqual([]);
  });
});
