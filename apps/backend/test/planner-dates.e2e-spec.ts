import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/mongoose';
import { ApiSuccess } from '@shared-types';
import { e2eMongoUri } from './support/e2e-mongo-uri';
import { Connection, Types } from 'mongoose';
import request from 'supertest';

/**
 * Story 17-01 — one-time workout plans for a calendar date
 * (`docs/spec/spec.md#17-01`). A date's one-time plan replaces its
 * weekday's plan for that date only; dates without one keep the weekly plan.
 */

interface PlannerEntryData {
  id: string;
  exerciseId: string;
  name: string;
  imageUrl?: string;
  sets: number;
  reps: number;
  weight: number | null;
}

interface DatedPlanData {
  date: string;
  day: string;
  isOneTime: boolean;
  exercises: PlannerEntryData[];
}

interface WorkoutDayData {
  day: string;
  isRestDay: boolean;
  isOneTime: boolean;
  exercises: (PlannerEntryData & { isDone: boolean })[];
  selfieUrl: string | null;
}

// Mirrors the backend's local-time date helpers (see workout-sessions.e2e-spec.ts).
const JS_DAY_TO_DAY_OF_WEEK = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
function dateIn(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}
function dateStringIn(days: number): string {
  const d = dateIn(days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function weekdayIn(days: number): string {
  return JS_DAY_TO_DAY_OF_WEEK[dateIn(days).getDay()];
}

const TODAY = dateStringIn(0);
const TOMORROW = dateStringIn(1);
const FUTURE = dateStringIn(2); // a different weekday from today and tomorrow
const NEXT_WEEK = dateStringIn(7); // same weekday as today
const YESTERDAY = dateStringIn(-1);

const squatId = new Types.ObjectId();
const benchPressId = new Types.ObjectId();
const hiddenId = new Types.ObjectId();

const exercise = (id: Types.ObjectId, name: string, extra: Record<string, unknown> = {}) => ({
  _id: id,
  name,
  equipments: ['Barbell'],
  bodyParts: ['Legs'],
  exerciseType: 'Strength',
  sortPriority: 1,
  relatedExercises: [],
  deletedAt: null,
  ...extra,
});

describe('Planner dates — one-time workouts (e2e)', () => {
  let app: INestApplication;
  let connection: Connection;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.MONGODB_URI = e2eMongoUri('thryve_test_planner_dates');

    const { AppModule } = await import('../src/app.module');
    const { configureApp } = await import('../src/core/bootstrap');

    const moduleFixture = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    connection = app.get<Connection>(getConnectionToken());
    await connection.asPromise();

    await connection.collection('exercises').insertMany([
      exercise(squatId, 'Squat', { imageUrl: 'https://example.com/squat.jpg' }),
      exercise(benchPressId, 'Bench Press'),
      exercise(hiddenId, 'Hidden Lift', { deletedAt: new Date() }),
    ]);

    // Weekly plans: today's weekday and FUTURE's weekday train squats;
    // tomorrow's weekday has no plan (a weekly rest day).
    await connection.collection('planner').insertMany([
      {
        day: weekdayIn(0),
        entries: [{ _id: new Types.ObjectId(), exerciseId: squatId, sets: 5, reps: 5, weight: 100, addedAt: new Date() }],
      },
      {
        day: weekdayIn(2),
        entries: [{ _id: new Types.ObjectId(), exerciseId: squatId, sets: 4, reps: 6, weight: 90, addedAt: new Date() }],
      },
    ]);
  }, 30000);

  afterAll(async () => {
    await app.close();
    delete process.env.MONGODB_URI;
  });

  afterEach(async () => {
    await connection.collection('dated_plans').deleteMany({});
    await connection.collection('workout_sessions').deleteMany({});
  });

  const put = (date: string, exercises: unknown) =>
    request(app.getHttpServer()).put(`/api/planner/dates/${date}`).send({ exercises });
  const get = (date: string) => request(app.getHttpServer()).get(`/api/planner/dates/${date}`);

  describe('GET / PUT / DELETE /api/planner/dates/:date', () => {
    // Criterion 2 — no one-time plan: the weekday's plan applies.
    it("returns the weekday's plan with isOneTime false when the date has no one-time plan", async () => {
      const res = await get(FUTURE).expect(200);
      const body: ApiSuccess<DatedPlanData> = res.body;

      expect(body.data.date).toBe(FUTURE);
      expect(body.data.day).toBe(weekdayIn(2));
      expect(body.data.isOneTime).toBe(false);
      expect(body.data.exercises.map((e) => [e.exerciseId, e.sets, e.reps, e.weight])).toEqual([[squatId.toString(), 4, 6, 90]]);
    });

    // Criteria 1, 2 — save and read back, order kept, entries resolved.
    it('saves a one-time plan that replaces the weekday plan for that date, keeping list order', async () => {
      const res = await put(FUTURE, [
        { exerciseId: benchPressId.toString(), sets: 4, reps: 8, weight: 62.5 },
        { exerciseId: squatId.toString(), sets: 3, reps: 5 },
      ]).expect(200);
      const saved: ApiSuccess<DatedPlanData> = res.body;

      expect(saved.data.isOneTime).toBe(true);
      expect(saved.data.day).toBe(weekdayIn(2));
      const [bench, squat] = saved.data.exercises;
      expect(bench).toMatchObject({ exerciseId: benchPressId.toString(), name: 'Bench Press', sets: 4, reps: 8, weight: 62.5 });
      expect(bench).not.toHaveProperty('imageUrl');
      expect(bench.id).toEqual(expect.any(String));
      expect(squat).toMatchObject({ exerciseId: squatId.toString(), name: 'Squat', imageUrl: 'https://example.com/squat.jpg', weight: null });

      const read: ApiSuccess<DatedPlanData> = (await get(FUTURE).expect(200)).body;
      expect(read.data).toEqual(saved.data);
    });

    // Criterion 8 — the weekly plan itself is untouched, and other dates of
    // the same weekday keep using it.
    it("leaves the weekly plan and other dates of the same weekday unchanged", async () => {
      await put(TODAY, [{ exerciseId: benchPressId.toString(), sets: 3, reps: 10 }]).expect(200);

      const weekly = await request(app.getHttpServer()).get(`/api/planner/${weekdayIn(0)}`).expect(200);
      expect(weekly.body.data.exercises.map((e: PlannerEntryData) => e.exerciseId)).toEqual([squatId.toString()]);

      const nextWeek: ApiSuccess<DatedPlanData> = (await get(NEXT_WEEK).expect(200)).body;
      expect(nextWeek.data.isOneTime).toBe(false);
      expect(nextWeek.data.exercises.map((e) => e.exerciseId)).toEqual([squatId.toString()]);
    });

    // Criterion 1 — a second PUT replaces the first; one document per date.
    it('replaces an earlier one-time plan for the same date', async () => {
      await put(FUTURE, [{ exerciseId: benchPressId.toString(), sets: 3, reps: 10 }]).expect(200);
      await put(FUTURE, [{ exerciseId: squatId.toString(), sets: 2, reps: 12 }]).expect(200);

      const read: ApiSuccess<DatedPlanData> = (await get(FUTURE).expect(200)).body;
      expect(read.data.exercises.map((e) => [e.exerciseId, e.sets, e.reps])).toEqual([[squatId.toString(), 2, 12]]);
      expect(await connection.collection('dated_plans').countDocuments({ date: FUTURE })).toBe(1);
    });

    // Criterion 1 — an empty list is an explicit rest day, not "no plan".
    it('saves an empty list as an explicit rest day', async () => {
      const res = await put(FUTURE, []).expect(200);
      expect(res.body.data).toMatchObject({ date: FUTURE, isOneTime: true, exercises: [] });
    });

    // Criterion 3
    it('DELETE removes the one-time plan so the date goes back to its weekday plan, and is idempotent', async () => {
      await put(FUTURE, []).expect(200);

      await request(app.getHttpServer()).delete(`/api/planner/dates/${FUTURE}`).expect(204);
      const read: ApiSuccess<DatedPlanData> = (await get(FUTURE).expect(200)).body;
      expect(read.data.isOneTime).toBe(false);
      expect(read.data.exercises).toHaveLength(1);

      await request(app.getHttpServer()).delete(`/api/planner/dates/${FUTURE}`).expect(204);
    });

    // Criterion 4
    it('allows writing today', async () => {
      await put(TODAY, [{ exerciseId: benchPressId.toString(), sets: 3, reps: 10 }]).expect(200);
    });

    it('rejects writes to a past date with 400 Problem Details, but still reads it', async () => {
      await put(YESTERDAY, []).expect(400).expect('Content-Type', /application\/problem\+json/);
      await request(app.getHttpServer()).delete(`/api/planner/dates/${YESTERDAY}`).expect(400);
      await get(YESTERDAY).expect(200);
    });

    // Criterion 5
    it.each(['not-a-date', '2026-02-30', '2026-9-1'])('rejects an invalid date (%s) with 400', async (date) => {
      await get(date).expect(400).expect('Content-Type', /application\/problem\+json/);
      await put(date, []).expect(400);
    });

    it('rejects an unknown exercise with 404', () =>
      put(FUTURE, [{ exerciseId: new Types.ObjectId().toString(), sets: 3, reps: 10 }]).expect(404));

    it('rejects a hidden exercise with 404', () => put(FUTURE, [{ exerciseId: hiddenId.toString(), sets: 3, reps: 10 }]).expect(404));

    it('rejects the same exercise twice in one list with 400', () =>
      put(FUTURE, [
        { exerciseId: squatId.toString(), sets: 3, reps: 10 },
        { exerciseId: squatId.toString(), sets: 2, reps: 5 },
      ]).expect(400));

    it.each([
      ['missing exercises', undefined],
      ['not an array', 'squat'],
      ['malformed exerciseId', [{ exerciseId: 'x', sets: 3, reps: 10 }]],
      ['zero sets', [{ exerciseId: squatId.toString(), sets: 0, reps: 10 }]],
      ['fractional reps', [{ exerciseId: squatId.toString(), sets: 3, reps: 1.5 }]],
      ['negative weight', [{ exerciseId: squatId.toString(), sets: 3, reps: 10, weight: -5 }]],
      ['missing reps', [{ exerciseId: squatId.toString(), sets: 3 }]],
    ])('rejects %s with 400', async (_label, exercises) => {
      await put(FUTURE, exercises).expect(400).expect('Content-Type', /application\/problem\+json/);
      expect(await connection.collection('dated_plans').countDocuments({})).toBe(0);
    });

    it('rejects more than 30 exercises with 400', () =>
      put(
        FUTURE,
        Array.from({ length: 31 }, () => ({ exerciseId: new Types.ObjectId().toString(), sets: 3, reps: 10 })),
      ).expect(400));
  });

  describe('workout sessions use the one-time plan (Criteria 6, 7)', () => {
    it("GET /workout-sessions/today shows the weekly plan with isOneTime false when today has no one-time plan", async () => {
      const res = await request(app.getHttpServer()).get('/api/workout-sessions/today').expect(200);
      const body: ApiSuccess<WorkoutDayData> = res.body;
      expect(body.data.isOneTime).toBe(false);
      expect(body.data.exercises.map((e) => e.exerciseId)).toEqual([squatId.toString()]);
    });

    it("GET /workout-sessions/today shows today's one-time plan", async () => {
      await put(TODAY, [{ exerciseId: benchPressId.toString(), sets: 4, reps: 8, weight: 60 }]).expect(200);

      const res = await request(app.getHttpServer()).get('/api/workout-sessions/today').expect(200);
      const body: ApiSuccess<WorkoutDayData> = res.body;
      expect(body.data.isOneTime).toBe(true);
      expect(body.data.isRestDay).toBe(false);
      expect(body.data.exercises.map((e) => [e.exerciseId, e.sets, e.reps, e.weight, e.isDone])).toEqual([
        [benchPressId.toString(), 4, 8, 60, false],
      ]);
    });

    it('an empty one-time plan makes today a rest day', async () => {
      await put(TODAY, []).expect(200);
      const res = await request(app.getHttpServer()).get('/api/workout-sessions/today').expect(200);
      expect(res.body.data).toMatchObject({ isRestDay: true, isOneTime: true, exercises: [] });
    });

    it("GET /workout-sessions/day/:date shows that date's one-time plan", async () => {
      await put(FUTURE, [{ exerciseId: benchPressId.toString(), sets: 4, reps: 8 }]).expect(200);
      const res = await request(app.getHttpServer()).get(`/api/workout-sessions/day/${FUTURE}`).expect(200);
      const body: ApiSuccess<WorkoutDayData> = res.body;
      expect(body.data.isOneTime).toBe(true);
      expect(body.data.exercises.map((e) => e.exerciseId)).toEqual([benchPressId.toString()]);
    });

    it("Mark as Done and Complete Workout check against today's one-time plan", async () => {
      await put(TODAY, [{ exerciseId: benchPressId.toString(), sets: 4, reps: 8 }]).expect(200);

      // Squat is in today's weekly plan but not in today's one-time plan.
      await request(app.getHttpServer())
        .patch(`/api/workout-sessions/today/exercises/${squatId.toString()}`)
        .send({ isDone: true })
        .expect(404);

      await request(app.getHttpServer()).post('/api/workout-sessions/today/complete').expect(409);

      await request(app.getHttpServer())
        .patch(`/api/workout-sessions/today/exercises/${benchPressId.toString()}`)
        .send({ isDone: true })
        .expect(200);

      const done = await request(app.getHttpServer()).post('/api/workout-sessions/today/complete').expect(201);
      expect(done.body.data.exerciseCount).toBe(1);
    });

    it('Complete Workout is rejected on a one-time rest day', async () => {
      await put(TODAY, []).expect(200);
      await request(app.getHttpServer()).post('/api/workout-sessions/today/complete').expect(400);
    });

    it('week-summary reports rest days per date, using one-time plans where they exist', async () => {
      // Today: weekly squats, but an empty one-time plan → rest.
      // Tomorrow: weekly rest day, but a one-time plan → training.
      // FUTURE: no one-time plan → its weekly squats → training.
      await put(TODAY, []).expect(200);
      await put(TOMORROW, [{ exerciseId: benchPressId.toString(), sets: 3, reps: 10 }]).expect(200);

      const res = await request(app.getHttpServer())
        .get('/api/workout-sessions/week-summary')
        .query({ from: TODAY, to: FUTURE })
        .expect(200);

      expect(res.body.data).toEqual([
        { date: TODAY, isRestDay: true, isLogged: false },
        { date: TOMORROW, isRestDay: false, isLogged: false },
        { date: FUTURE, isRestDay: false, isLogged: false },
      ]);
    });
  });

  describe('Story 17-02 — single-entry edits, swap and move on a date', () => {
    const entryPath = (date: string, entryId?: string) =>
      `/api/planner/dates/${date}/exercises${entryId ? `/${entryId}` : ''}`;

    // Criterion 2 — copy-on-first-write: the first change to a date without
    // a one-time plan copies its weekday plan (keeping entry ids), then applies.
    it('POST adds an exercise to a date with no one-time plan by copying the weekday plan first', async () => {
      const weekly: ApiSuccess<DatedPlanData> = (await get(FUTURE).expect(200)).body;
      const weeklyEntryId = weekly.data.exercises[0].id;

      const res = await request(app.getHttpServer()).post(entryPath(FUTURE)).send({ exerciseId: benchPressId.toString() }).expect(201);
      expect(res.body.data).toMatchObject({ exerciseId: benchPressId.toString(), name: 'Bench Press', sets: 3, reps: 10, weight: null });

      const read: ApiSuccess<DatedPlanData> = (await get(FUTURE).expect(200)).body;
      expect(read.data.isOneTime).toBe(true);
      expect(read.data.exercises.map((e) => [e.id, e.exerciseId, e.sets, e.reps, e.weight])).toEqual([
        [weeklyEntryId, squatId.toString(), 4, 6, 90],
        [res.body.data.id, benchPressId.toString(), 3, 10, null],
      ]);

      // The weekly plan itself is unchanged.
      const weeklyAfter = await request(app.getHttpServer()).get(`/api/planner/${weekdayIn(2)}`).expect(200);
      expect(weeklyAfter.body.data.exercises).toHaveLength(1);
    });

    it('POST blocks a duplicate (409), unknown or hidden exercise (404), and past dates (400)', async () => {
      await request(app.getHttpServer()).post(entryPath(FUTURE)).send({ exerciseId: squatId.toString() }).expect(409);
      await request(app.getHttpServer()).post(entryPath(FUTURE)).send({ exerciseId: new Types.ObjectId().toString() }).expect(404);
      await request(app.getHttpServer()).post(entryPath(FUTURE)).send({ exerciseId: hiddenId.toString() }).expect(404);
      await request(app.getHttpServer()).post(entryPath(YESTERDAY)).send({ exerciseId: benchPressId.toString() }).expect(400);
      await request(app.getHttpServer()).post(entryPath(FUTURE)).send({ exerciseId: 'x' }).expect(400);
      // None of the failed attempts created a one-time plan.
      expect(await connection.collection('dated_plans').countDocuments({})).toBe(0);
    });

    it("PATCH edits a weekly entry by its id, creating the date's one-time plan; the weekly plan is untouched", async () => {
      const weekly: ApiSuccess<DatedPlanData> = (await get(FUTURE).expect(200)).body;
      const entryId = weekly.data.exercises[0].id;

      const res = await request(app.getHttpServer()).patch(entryPath(FUTURE, entryId)).send({ sets: 2, weight: 70 }).expect(200);
      expect(res.body.data).toMatchObject({ id: entryId, sets: 2, reps: 6, weight: 70 });

      const read: ApiSuccess<DatedPlanData> = (await get(FUTURE).expect(200)).body;
      expect(read.data.isOneTime).toBe(true);
      expect(read.data.exercises[0]).toMatchObject({ id: entryId, sets: 2, weight: 70 });

      const weeklyAfter = await request(app.getHttpServer()).get(`/api/planner/${weekdayIn(2)}`).expect(200);
      expect(weeklyAfter.body.data.exercises[0]).toMatchObject({ sets: 4, weight: 90 });
    });

    it('PATCH validates fields (400) and an unknown entry id (404) without creating a plan', async () => {
      const weekly: ApiSuccess<DatedPlanData> = (await get(FUTURE).expect(200)).body;
      await request(app.getHttpServer()).patch(entryPath(FUTURE, weekly.data.exercises[0].id)).send({ sets: 0 }).expect(400);
      await request(app.getHttpServer()).patch(entryPath(FUTURE, new Types.ObjectId().toString())).send({ sets: 2 }).expect(404);
      await request(app.getHttpServer()).patch(entryPath(FUTURE, 'nope')).send({ sets: 2 }).expect(404);
      expect(await connection.collection('dated_plans').countDocuments({})).toBe(0);
    });

    it('DELETE removes one entry; deleting the last one leaves an explicit rest day', async () => {
      const weekly: ApiSuccess<DatedPlanData> = (await get(FUTURE).expect(200)).body;
      await request(app.getHttpServer()).delete(entryPath(FUTURE, weekly.data.exercises[0].id)).expect(204);

      const read: ApiSuccess<DatedPlanData> = (await get(FUTURE).expect(200)).body;
      expect(read.data).toMatchObject({ isOneTime: true, exercises: [] });

      await request(app.getHttpServer()).delete(entryPath(FUTURE, weekly.data.exercises[0].id)).expect(404);
    });

    it('swap replaces the exercise in place, keeping sets/reps/weight and position', async () => {
      await put(FUTURE, [
        { exerciseId: squatId.toString(), sets: 4, reps: 6, weight: 90 },
        { exerciseId: benchPressId.toString(), sets: 3, reps: 8 },
      ]).expect(200);
      const before: ApiSuccess<DatedPlanData> = (await get(FUTURE).expect(200)).body;
      const squatEntry = before.data.exercises[0];
      const deadliftId = new Types.ObjectId();
      await connection.collection('exercises').insertOne(exercise(deadliftId, 'Deadlift'));

      const res = await request(app.getHttpServer())
        .post(`${entryPath(FUTURE, squatEntry.id)}/swap`)
        .send({ exerciseId: deadliftId.toString() })
        .expect(200);
      expect(res.body.data).toMatchObject({ id: squatEntry.id, exerciseId: deadliftId.toString(), name: 'Deadlift', sets: 4, reps: 6, weight: 90 });

      const after: ApiSuccess<DatedPlanData> = (await get(FUTURE).expect(200)).body;
      expect(after.data.exercises.map((e) => e.exerciseId)).toEqual([deadliftId.toString(), benchPressId.toString()]);

      // Swapping to an exercise already in the list → 409; hidden → 404.
      await request(app.getHttpServer())
        .post(`${entryPath(FUTURE, squatEntry.id)}/swap`)
        .send({ exerciseId: benchPressId.toString() })
        .expect(409);
      await request(app.getHttpServer())
        .post(`${entryPath(FUTURE, squatEntry.id)}/swap`)
        .send({ exerciseId: hiddenId.toString() })
        .expect(404);
      await connection.collection('exercises').deleteOne({ _id: deadliftId });
    });

    it("swapping today's DONE exercise leaves the new one not done", async () => {
      await put(TODAY, [{ exerciseId: squatId.toString(), sets: 3, reps: 5 }]).expect(200);
      await request(app.getHttpServer()).patch(`/api/workout-sessions/today/exercises/${squatId.toString()}`).send({ isDone: true }).expect(200);
      const plan: ApiSuccess<DatedPlanData> = (await get(TODAY).expect(200)).body;

      await request(app.getHttpServer())
        .post(`${entryPath(TODAY, plan.data.exercises[0].id)}/swap`)
        .send({ exerciseId: benchPressId.toString() })
        .expect(200);

      const today = await request(app.getHttpServer()).get('/api/workout-sessions/today').expect(200);
      expect(today.body.data.exercises.map((e: { exerciseId: string; isDone: boolean }) => [e.exerciseId, e.isDone])).toEqual([
        [benchPressId.toString(), false],
      ]);
    });

    // Criterion 4 — move.
    it("move puts the source's one-time plan on the target date and sends the source back to its weekday plan", async () => {
      await put(TOMORROW, [{ exerciseId: benchPressId.toString(), sets: 4, reps: 8, weight: 60 }]).expect(200);

      const res = await request(app.getHttpServer()).post(`/api/planner/dates/${TOMORROW}/move`).send({ to: FUTURE }).expect(200);
      expect(res.body.data).toMatchObject({ date: FUTURE, isOneTime: true });
      expect(res.body.data.exercises.map((e: PlannerEntryData) => [e.exerciseId, e.sets, e.reps, e.weight])).toEqual([
        [benchPressId.toString(), 4, 8, 60],
      ]);

      const source: ApiSuccess<DatedPlanData> = (await get(TOMORROW).expect(200)).body;
      expect(source.data.isOneTime).toBe(false);
    });

    it('move replaces an existing one-time plan on the target', async () => {
      await put(TOMORROW, [{ exerciseId: benchPressId.toString(), sets: 4, reps: 8 }]).expect(200);
      await put(FUTURE, []).expect(200);
      await request(app.getHttpServer()).post(`/api/planner/dates/${TOMORROW}/move`).send({ to: FUTURE }).expect(200);
      const target: ApiSuccess<DatedPlanData> = (await get(FUTURE).expect(200)).body;
      expect(target.data.exercises.map((e) => e.exerciseId)).toEqual([benchPressId.toString()]);
    });

    it('move rejects a source with no one-time plan (404), same date, past dates and a bad target (400)', async () => {
      await request(app.getHttpServer()).post(`/api/planner/dates/${TOMORROW}/move`).send({ to: FUTURE }).expect(404);
      await put(TOMORROW, []).expect(200);
      await request(app.getHttpServer()).post(`/api/planner/dates/${TOMORROW}/move`).send({ to: TOMORROW }).expect(400);
      await request(app.getHttpServer()).post(`/api/planner/dates/${TOMORROW}/move`).send({ to: YESTERDAY }).expect(400);
      await request(app.getHttpServer()).post(`/api/planner/dates/${TOMORROW}/move`).send({ to: 'soon' }).expect(400);
      await request(app.getHttpServer()).post(`/api/planner/dates/${TOMORROW}/move`).send({}).expect(400);
      await request(app.getHttpServer()).post(`/api/planner/dates/${YESTERDAY}/move`).send({ to: FUTURE }).expect(400);
    });
  });

  describe('Story 17-04 — make a one-time workout recurring', () => {
    const makeRecurring = (date: string, body: Record<string, unknown>) =>
      request(app.getHttpServer()).post(`/api/planner/dates/${date}/make-recurring`).send(body);
    const weekly = async (day: string): Promise<PlannerEntryData[]> =>
      (await request(app.getHttpServer()).get(`/api/planner/${day}`).expect(200)).body.data.exercises;

    // Tomorrow's weekday has no weekly plan; FUTURE's weekday has weekly squats.
    afterEach(async () => {
      await connection.collection('planner').deleteMany({ day: weekdayIn(1) });
      await connection.collection('planner').updateOne(
        { day: weekdayIn(2) },
        { $set: { entries: [{ _id: new Types.ObjectId(), exerciseId: squatId, sets: 4, reps: 6, weight: 90, addedAt: new Date() }] } },
      );
    });

    it('replace: the weekday plan becomes a copy of the date\'s list, with sets/reps/weight', async () => {
      await put(TOMORROW, [
        { exerciseId: benchPressId.toString(), sets: 4, reps: 8, weight: 60 },
        { exerciseId: squatId.toString(), sets: 3, reps: 5 },
      ]).expect(200);

      const res = await makeRecurring(TOMORROW, { day: weekdayIn(2), mode: 'replace' }).expect(200);
      expect(res.body.data).toEqual({ day: weekdayIn(2), copied: 2, skipped: 0 });

      expect((await weekly(weekdayIn(2))).map((e) => [e.exerciseId, e.sets, e.reps, e.weight])).toEqual([
        [benchPressId.toString(), 4, 8, 60],
        [squatId.toString(), 3, 5, null],
      ]);
      // The one-time plan stays on its own date.
      expect(((await get(TOMORROW).expect(200)).body as ApiSuccess<DatedPlanData>).data.isOneTime).toBe(true);
    });

    it('add: appends to the weekday plan, skipping exercises it already has', async () => {
      await put(TOMORROW, [
        { exerciseId: squatId.toString(), sets: 3, reps: 5 },
        { exerciseId: benchPressId.toString(), sets: 4, reps: 8, weight: 60 },
      ]).expect(200);

      const res = await makeRecurring(TOMORROW, { day: weekdayIn(2), mode: 'add' }).expect(200);
      expect(res.body.data).toEqual({ day: weekdayIn(2), copied: 1, skipped: 1 });
      expect((await weekly(weekdayIn(2))).map((e) => [e.exerciseId, e.sets])).toEqual([
        [squatId.toString(), 4],
        [benchPressId.toString(), 4],
      ]);
    });

    it('works into a weekday with no plan yet', async () => {
      await put(FUTURE, [{ exerciseId: benchPressId.toString(), sets: 3, reps: 10 }]).expect(200);
      await makeRecurring(FUTURE, { day: weekdayIn(1), mode: 'add' }).expect(200);
      expect((await weekly(weekdayIn(1))).map((e) => e.exerciseId)).toEqual([benchPressId.toString()]);
    });

    it('skips exercises hidden since they were planned', async () => {
      await put(TOMORROW, [
        { exerciseId: benchPressId.toString(), sets: 3, reps: 10 },
        { exerciseId: squatId.toString(), sets: 3, reps: 5 },
      ]).expect(200);
      await connection.collection('exercises').updateOne({ _id: benchPressId }, { $set: { deletedAt: new Date() } });
      try {
        const res = await makeRecurring(TOMORROW, { day: weekdayIn(1), mode: 'replace' }).expect(200);
        expect(res.body.data).toEqual({ day: weekdayIn(1), copied: 1, skipped: 1 });
        expect((await weekly(weekdayIn(1))).map((e) => e.exerciseId)).toEqual([squatId.toString()]);
      } finally {
        await connection.collection('exercises').updateOne({ _id: benchPressId }, { $set: { deletedAt: null } });
      }
    });

    it('works from a past date (its plan is only read)', async () => {
      await connection.collection('dated_plans').insertOne({
        date: YESTERDAY,
        entries: [{ _id: new Types.ObjectId(), exerciseId: benchPressId, sets: 5, reps: 5, weight: 70, addedAt: new Date() }],
      });
      await makeRecurring(YESTERDAY, { day: weekdayIn(1), mode: 'replace' }).expect(200);
      expect((await weekly(weekdayIn(1))).map((e) => [e.exerciseId, e.weight])).toEqual([[benchPressId.toString(), 70]]);
    });

    it('rejects a date with no one-time plan (404) and bad input (400)', async () => {
      await makeRecurring(TOMORROW, { day: weekdayIn(1), mode: 'add' }).expect(404);
      await put(TOMORROW, []).expect(200);
      await makeRecurring(TOMORROW, { day: 'funday', mode: 'add' }).expect(400);
      await makeRecurring(TOMORROW, { day: weekdayIn(1), mode: 'merge' }).expect(400);
      await makeRecurring(TOMORROW, { mode: 'add' }).expect(400);
      await makeRecurring('2026-02-30', { day: weekdayIn(1), mode: 'add' }).expect(400);
    });
  });

  describe('Story 17-05 — list a date range', () => {
    const list = (query: Record<string, string>) => request(app.getHttpServer()).get('/api/planner/dates').query(query);

    it('lists every date in the range with its effective plan summary', async () => {
      await put(TODAY, []).expect(200);
      await put(TOMORROW, [
        { exerciseId: benchPressId.toString(), sets: 3, reps: 10 },
        { exerciseId: squatId.toString(), sets: 3, reps: 5 },
      ]).expect(200);

      const res = await list({ from: TODAY, to: FUTURE }).expect(200);
      expect(res.body.data).toEqual([
        { date: TODAY, day: weekdayIn(0), isOneTime: true, exerciseCount: 0 },
        { date: TOMORROW, day: weekdayIn(1), isOneTime: true, exerciseCount: 2 },
        { date: FUTURE, day: weekdayIn(2), isOneTime: false, exerciseCount: 1 },
      ]);
    });

    it('includes past dates (read-only listing)', async () => {
      const res = await list({ from: YESTERDAY, to: TODAY }).expect(200);
      expect(res.body.data.map((d: { date: string }) => d.date)).toEqual([YESTERDAY, TODAY]);
    });

    it('allows up to 93 days', async () => {
      const res = await list({ from: TODAY, to: dateStringIn(92) }).expect(200);
      expect(res.body.data).toHaveLength(93);
    });

    it.each([
      ['a range over 93 days', { from: TODAY, to: dateStringIn(93) }],
      ['"to" before "from"', { from: TOMORROW, to: TODAY }],
      ['a missing "to"', { from: TODAY }],
      ['a malformed date', { from: 'today', to: TOMORROW }],
      ['an impossible date', { from: '2026-02-30', to: '2026-03-02' }],
    ])('rejects %s with 400', async (_label, query) => {
      await list(query as Record<string, string>).expect(400).expect('Content-Type', /application\/problem\+json/);
    });

    it('does not break the weekly GET /api/planner/:day route', async () => {
      const res = await request(app.getHttpServer()).get(`/api/planner/${weekdayIn(0)}`).expect(200);
      expect(res.body.data.day).toBe(weekdayIn(0));
    });
  });
});
