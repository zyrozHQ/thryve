import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/mongoose';
import { ApiSuccess } from '@shared-types';
import { Connection, Types } from 'mongoose';
import request from 'supertest';
import { e2eMongoUri } from './support/e2e-mongo-uri';

/**
 * Story 17-03 — one-time habits (`docs/spec/spec.md#17-03`): schedule
 * `once` + a date. Due only that date, alongside recurring habits; no
 * streak (always 0); missed only for its own date.
 */

interface HabitData {
  id: string;
  name: string;
  repeat: string;
  date?: string;
  selectedDays?: string[];
  streak: number;
  isDone?: boolean;
}

function dateIn(days: number): Date {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d;
}
function dateStringIn(days: number): string {
  const d = dateIn(days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const TODAY = dateStringIn(0);
const TOMORROW = dateStringIn(1);
const NEXT_WEEK = dateStringIn(7);
const YESTERDAY = dateStringIn(-1);

const base = { icon: 'book', timeOfDay: '08:00', remindersEnabled: true, remindBeforeMinutes: 10 };

describe('One-time habits (e2e)', () => {
  let app: INestApplication;
  let connection: Connection;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.MONGODB_URI = e2eMongoUri('thryve_test_habits_one_time');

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
    await connection.collection('sweep_state').deleteMany({});
  });

  const create = (body: Record<string, unknown>) => request(app.getHttpServer()).post('/api/habits').send({ ...base, ...body });
  const due = async (date: string): Promise<HabitData[]> =>
    ((await request(app.getHttpServer()).get('/api/habits/due').query({ date }).expect(200)).body as ApiSuccess<HabitData[]>).data;

  // Criterion 1
  it('creates a one-time habit with its date and a streak of 0', async () => {
    const res = await create({ name: 'InBody scan', repeat: 'once', date: TOMORROW }).expect(201);
    const habit = (res.body as ApiSuccess<HabitData>).data;

    expect(habit).toMatchObject({ name: 'InBody scan', repeat: 'once', date: TOMORROW, streak: 0 });
    expect(habit).not.toHaveProperty('selectedDays');
  });

  it('accepts today as the date', () => create({ name: 'Waist check', repeat: 'once', date: TODAY }).expect(201));

  it.each([
    ['no date', {}],
    ['a past date', { date: YESTERDAY }],
    ['a malformed date', { date: '23-11-2026' }],
    ['an impossible date', { date: '2026-02-30' }],
  ])('rejects a one-time habit with %s (400)', async (_label, extra) => {
    await create({ name: 'Bad', repeat: 'once', ...extra })
      .expect(400)
      .expect('Content-Type', /application\/problem\+json/);
    expect(await connection.collection('habits').countDocuments({})).toBe(0);
  });

  it('ignores a date sent with a recurring habit', async () => {
    const res = await create({ name: 'Water', repeat: 'daily', date: TOMORROW }).expect(201);
    expect((res.body as ApiSuccess<HabitData>).data).not.toHaveProperty('date');
  });

  // Criterion 2
  it('is due only on its own date, next to the recurring habits', async () => {
    await create({ name: 'Water', repeat: 'daily' }).expect(201);
    await create({ name: 'InBody scan', repeat: 'once', date: TOMORROW }).expect(201);

    expect((await due(TODAY)).map((h) => h.name)).toEqual(['Water']);
    expect((await due(TOMORROW)).map((h) => h.name).sort()).toEqual(['InBody scan', 'Water']);
    expect((await due(NEXT_WEEK)).map((h) => h.name)).toEqual(['Water']);
  });

  it('can be checked off on its date like any habit, and its streak stays 0', async () => {
    const created = (await create({ name: 'Waist check', repeat: 'once', date: TODAY }).expect(201)).body as ApiSuccess<HabitData>;
    const id = created.data.id;

    await request(app.getHttpServer()).post(`/api/habits/${id}/completions/${TODAY}`).expect(201);

    const today = await due(TODAY);
    expect(today.find((h) => h.id === id)).toMatchObject({ isDone: true, streak: 0 });
  });

  it('shows up in the full habit list with its date', async () => {
    await create({ name: 'InBody scan', repeat: 'once', date: TOMORROW }).expect(201);
    const res = await request(app.getHttpServer()).get('/api/habits').expect(200);
    expect((res.body as ApiSuccess<HabitData[]>).data).toEqual([expect.objectContaining({ repeat: 'once', date: TOMORROW })]);
  });

  // Criterion 4 (changed 2026-11-18) — the list drops a one-time habit once
  // it's done or its date has passed; its record is kept.
  it('drops a one-time habit from the list once it is ticked off, and brings it back if unticked', async () => {
    const created = (await create({ name: 'Waist check', repeat: 'once', date: TODAY }).expect(201)).body as ApiSuccess<HabitData>;
    const id = created.data.id;
    const list = async () =>
      ((await request(app.getHttpServer()).get('/api/habits').expect(200)).body as ApiSuccess<HabitData[]>).data.map((h) => h.id);

    expect(await list()).toEqual([id]);

    await request(app.getHttpServer()).post(`/api/habits/${id}/completions/${TODAY}`).expect(201);
    expect(await list()).toEqual([]);
    // Still on today's Dashboard, ticked, and still readable by id.
    expect((await due(TODAY)).find((h) => h.id === id)).toMatchObject({ isDone: true });
    await request(app.getHttpServer()).get(`/api/habits/${id}`).expect(200);

    await request(app.getHttpServer()).delete(`/api/habits/${id}/completions/${TODAY}`).expect(204);
    expect(await list()).toEqual([id]);
  });

  it('drops a one-time habit from the list once its date has passed, done or not, keeping its record', async () => {
    const pastId = new Types.ObjectId();
    await connection.collection('habits').insertOne({
      _id: pastId,
      name: 'Past one-off',
      icon: 'book',
      repeat: 'once',
      date: YESTERDAY,
      timeOfDay: '08:00',
      remindersEnabled: false,
      remindBeforeMinutes: 10,
      createdAt: dateIn(-3),
      updatedAt: dateIn(-3),
    });
    await create({ name: 'Water', repeat: 'daily' }).expect(201);
    await create({ name: 'Upcoming', repeat: 'once', date: TOMORROW }).expect(201);

    const res = await request(app.getHttpServer()).get('/api/habits').expect(200);
    expect((res.body as ApiSuccess<HabitData[]>).data.map((h) => h.name).sort()).toEqual(['Upcoming', 'Water']);
    expect(await connection.collection('habits').countDocuments({ _id: pastId })).toBe(1);
  });

  // Criterion 3 — the sweep marks it missed for its own date only.
  it('the sweep marks an unchecked one-time habit missed on its date only', async () => {
    const onceId = new Types.ObjectId();
    await connection.collection('habits').insertOne({
      _id: onceId,
      name: 'Old one-off',
      icon: 'book',
      repeat: 'once',
      date: dateStringIn(-2),
      timeOfDay: '08:00',
      remindersEnabled: false,
      remindBeforeMinutes: 10,
      createdAt: dateIn(-5),
      updatedAt: dateIn(-5),
    });
    await connection.collection('sweep_state').insertOne({ key: 'habits', lastSweptDate: dateStringIn(-4) });

    await request(app.getHttpServer()).post('/api/habits/sweep').expect(200);

    const entries = await connection.collection('habit_completions').find({ habitId: onceId }).toArray();
    expect(entries.map((e) => [e.date, e.status])).toEqual([[dateStringIn(-2), 'missed']]);
  });

  // Editing
  it('can move a one-time habit to another future date', async () => {
    const created = (await create({ name: 'InBody scan', repeat: 'once', date: TOMORROW }).expect(201)).body as ApiSuccess<HabitData>;
    const res = await request(app.getHttpServer()).patch(`/api/habits/${created.data.id}`).send({ date: NEXT_WEEK }).expect(200);
    expect((res.body as ApiSuccess<HabitData>).data.date).toBe(NEXT_WEEK);
  });

  it('rejects moving a one-time habit to a past date (400)', async () => {
    const created = (await create({ name: 'InBody scan', repeat: 'once', date: TOMORROW }).expect(201)).body as ApiSuccess<HabitData>;
    await request(app.getHttpServer()).patch(`/api/habits/${created.data.id}`).send({ date: YESTERDAY }).expect(400);
  });

  it('allows editing other fields of a one-time habit after its date has passed', async () => {
    const id = new Types.ObjectId();
    await connection.collection('habits').insertOne({
      _id: id,
      name: 'Past one-off',
      icon: 'book',
      repeat: 'once',
      date: YESTERDAY,
      timeOfDay: '08:00',
      remindersEnabled: false,
      remindBeforeMinutes: 10,
      createdAt: dateIn(-3),
      updatedAt: dateIn(-3),
    });
    const res = await request(app.getHttpServer()).patch(`/api/habits/${id.toString()}`).send({ name: 'Renamed' }).expect(200);
    expect((res.body as ApiSuccess<HabitData>).data).toMatchObject({ name: 'Renamed', date: YESTERDAY });
  });

  // The iPhone form resends every field on save, including an unchanged
  // (now past) date — that must not be rejected.
  it('accepts resending a one-time habit\'s unchanged past date with the full form', async () => {
    const id = new Types.ObjectId();
    await connection.collection('habits').insertOne({
      _id: id,
      name: 'Past one-off',
      icon: 'book',
      repeat: 'once',
      date: YESTERDAY,
      timeOfDay: '08:00',
      remindersEnabled: false,
      remindBeforeMinutes: 10,
      createdAt: dateIn(-3),
      updatedAt: dateIn(-3),
    });
    await request(app.getHttpServer())
      .patch(`/api/habits/${id.toString()}`)
      .send({ ...base, name: 'Renamed', repeat: 'once', date: YESTERDAY })
      .expect(200);
  });

  it('switching a one-time habit to daily drops its date', async () => {
    const created = (await create({ name: 'Walk', repeat: 'once', date: TOMORROW }).expect(201)).body as ApiSuccess<HabitData>;
    const res = await request(app.getHttpServer()).patch(`/api/habits/${created.data.id}`).send({ repeat: 'daily' }).expect(200);
    expect((res.body as ApiSuccess<HabitData>).data.repeat).toBe('daily');
    expect((res.body as ApiSuccess<HabitData>).data).not.toHaveProperty('date');
    const stored = await connection.collection('habits').findOne({ _id: new Types.ObjectId(created.data.id) });
    expect(stored?.date).toBeUndefined();
  });

  // Story 17-04 — make it recurring: today's done one-time habit, switched
  // to daily, starts a normal streak from that day.
  it('a one-time habit made daily keeps its completion and starts its streak from it', async () => {
    const created = (await create({ name: 'Walk', repeat: 'once', date: TODAY }).expect(201)).body as ApiSuccess<HabitData>;
    const id = created.data.id;
    await request(app.getHttpServer()).post(`/api/habits/${id}/completions/${TODAY}`).expect(201);

    const res = await request(app.getHttpServer()).patch(`/api/habits/${id}`).send({ ...base, name: 'Walk', repeat: 'daily' }).expect(200);
    expect((res.body as ApiSuccess<HabitData>).data).toMatchObject({ repeat: 'daily', streak: 1 });
    expect((await due(TODAY)).find((h) => h.id === id)).toMatchObject({ isDone: true, streak: 1 });
  });

  it('switching a recurring habit to one-time requires a date', async () => {
    const created = (await create({ name: 'Walk', repeat: 'daily' }).expect(201)).body as ApiSuccess<HabitData>;
    await request(app.getHttpServer()).patch(`/api/habits/${created.data.id}`).send({ repeat: 'once' }).expect(400);
    const res = await request(app.getHttpServer())
      .patch(`/api/habits/${created.data.id}`)
      .send({ repeat: 'once', date: TOMORROW })
      .expect(200);
    expect((res.body as ApiSuccess<HabitData>).data).toMatchObject({ repeat: 'once', date: TOMORROW, streak: 0 });
  });
});
