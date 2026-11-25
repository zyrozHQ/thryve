import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/mongoose';
import { Connection, Types } from 'mongoose';
import request from 'supertest';
import { e2eMongoUri } from './support/e2e-mongo-uri';

/**
 * Story 19-02 — a habit's last N days for the admin's Habits page
 * (`docs/spec/spec.md#19-02`): done / missed / pending (today, not yet) /
 * not due, oldest first, ending today.
 */

const JS_DAY = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const dateIn = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d;
};
const ymd = (offset: number) => {
  const d = dateIn(offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

describe('Habits — history (e2e)', () => {
  let app: INestApplication;
  let connection: Connection;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.MONGODB_URI = e2eMongoUri('thryve_test_habits_history');

    const { AppModule } = await import('../src/app.module');
    const { configureApp } = await import('../src/core/bootstrap');

    const moduleFixture = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    connection = app.get<Connection>(getConnectionToken());
    await connection.asPromise();
  }, 30000);

  afterAll(async () => {
    await app.close();
    delete process.env.MONGODB_URI;
  });

  afterEach(async () => {
    await connection.collection('habits').deleteMany({});
    await connection.collection('habit_completions').deleteMany({});
  });

  const insertHabit = async (extra: Record<string, unknown>) => {
    const _id = new Types.ObjectId();
    await connection.collection('habits').insertOne({
      _id,
      name: 'Water',
      icon: 'waterDrop',
      repeat: 'daily',
      timeOfDay: '09:00',
      remindersEnabled: false,
      remindBeforeMinutes: 10,
      createdAt: dateIn(-30),
      updatedAt: new Date(),
      ...extra,
    });
    return _id;
  };
  const history = async (id: Types.ObjectId, days?: number) => {
    const res = await request(app.getHttpServer())
      .get(`/api/habits/${id.toString()}/history${days ? `?days=${days}` : ''}`)
      .expect(200);
    return (res.body as { data: { date: string; status: string }[] }).data;
  };

  it('a daily habit: done, missed (with or without a sweep row) and pending today, last 7 days by default', async () => {
    const id = await insertHabit({});
    await connection.collection('habit_completions').insertMany([
      { habitId: id, date: ymd(-1), status: 'done' },
      { habitId: id, date: ymd(-2), status: 'missed' },
      { habitId: id, date: ymd(-4), status: 'done' },
    ]);
    const rows = await history(id);
    expect(rows.map((r) => r.date)).toEqual([ymd(-6), ymd(-5), ymd(-4), ymd(-3), ymd(-2), ymd(-1), ymd(0)]);
    expect(rows.map((r) => r.status)).toEqual(['missed', 'missed', 'done', 'missed', 'missed', 'done', 'pending']);
  });

  it('today is done once ticked', async () => {
    const id = await insertHabit({});
    await connection.collection('habit_completions').insertOne({ habitId: id, date: ymd(0), status: 'done' });
    const rows = await history(id, 1);
    expect(rows).toEqual([{ date: ymd(0), status: 'done' }]);
  });

  it('specific days are not due on other weekdays, and nothing is due before the habit existed', async () => {
    const id = await insertHabit({ repeat: 'specificDays', selectedDays: [JS_DAY[dateIn(-1).getDay()]], createdAt: dateIn(-3) });
    const rows = await history(id, 7);
    const statuses = Object.fromEntries(rows.map((r) => [r.date, r.status]));
    expect(statuses[ymd(-1)]).toBe('missed');
    expect(statuses[ymd(-2)]).toBe('not_due');
    expect(statuses[ymd(-5)]).toBe('not_due'); // before it existed
  });

  it('a one-time habit is due only on its date', async () => {
    const id = await insertHabit({ repeat: 'once', date: ymd(-2) });
    const rows = await history(id, 3);
    expect(rows.map((r) => r.status)).toEqual(['missed', 'not_due', 'not_due']);
  });

  it('404 for an unknown habit, 400 for a bad range', async () => {
    await request(app.getHttpServer()).get(`/api/habits/${new Types.ObjectId().toString()}/history`).expect(404);
    const id = await insertHabit({});
    await request(app.getHttpServer()).get(`/api/habits/${id.toString()}/history?days=0`).expect(400);
    await request(app.getHttpServer()).get(`/api/habits/${id.toString()}/history?days=92`).expect(400);
  });
});
