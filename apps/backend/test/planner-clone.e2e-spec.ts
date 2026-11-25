import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/mongoose';
import { ApiSuccess } from '@shared-types';
import { e2eMongoUri } from './support/e2e-mongo-uri';
import { Connection, Types } from 'mongoose';
import request from 'supertest';

/**
 * Story 14-01 — clone a day's plan (`docs/spec/spec.md#14-01`).
 * `POST /planner/:day/clone-from/:sourceDay` appends copies of the source
 * day's entries to the end of the target day, skipping exercises already in
 * the target and hidden ones; nothing in the target is removed or changed.
 */

interface PlannerEntryData {
  id: string;
  exerciseId: string;
  name: string;
  sets: number;
  reps: number;
  weight: number | null;
}

interface CloneResultData {
  day: string;
  exercises: PlannerEntryData[];
  copied: number;
  skippedDuplicates: number;
  skippedHidden: number;
}

interface WorkoutDayData {
  exercises: (PlannerEntryData & { isDone: boolean })[];
  isOneTime: boolean;
}

const JS_DAY_TO_DAY_OF_WEEK = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const dateIn = (days: number): Date => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
};
const dateStringIn = (days: number): string => {
  const d = dateIn(days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const weekdayIn = (days: number): string => JS_DAY_TO_DAY_OF_WEEK[dateIn(days).getDay()];

const squatId = new Types.ObjectId();
const benchId = new Types.ObjectId();
const rowId = new Types.ObjectId();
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

const entry = (exerciseId: Types.ObjectId, sets: number, reps: number, weight: number | null = null) => ({
  _id: new Types.ObjectId(),
  exerciseId,
  sets,
  reps,
  weight,
  addedAt: new Date(),
});

describe('Planner — clone a day (e2e)', () => {
  let app: INestApplication;
  let connection: Connection;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.MONGODB_URI = e2eMongoUri('thryve_test_planner_clone');

    const { AppModule } = await import('../src/app.module');
    const { configureApp } = await import('../src/core/bootstrap');

    const moduleFixture = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    connection = app.get<Connection>(getConnectionToken());
    await connection.asPromise();

    await connection
      .collection('exercises')
      .insertMany([
        exercise(squatId, 'Squat'),
        exercise(benchId, 'Bench Press'),
        exercise(rowId, 'Row'),
        exercise(hiddenId, 'Hidden Lift', { deletedAt: new Date() }),
      ]);
  }, 30000);

  afterAll(async () => {
    await app.close();
    delete process.env.MONGODB_URI;
  });

  afterEach(async () => {
    await connection.collection('planner').deleteMany({});
    await connection.collection('dated_plans').deleteMany({});
    await connection.collection('workout_sessions').deleteMany({});
  });

  const seedDay = (day: string, entries: ReturnType<typeof entry>[]) =>
    connection.collection('planner').insertOne({ day, entries });
  const clone = (day: string, sourceDay: string) =>
    request(app.getHttpServer()).post(`/api/planner/${day}/clone-from/${sourceDay}`);
  const getDay = async (day: string) =>
    (await request(app.getHttpServer()).get(`/api/planner/${day}`).expect(200)).body as ApiSuccess<{ exercises: PlannerEntryData[] }>;

  it('appends the source entries to the end of the target, in order, with sets/reps/weight', async () => {
    await seedDay('mon', [entry(squatId, 4, 8, 60), entry(rowId, 3, 10, null)]);
    await seedDay('thu', [entry(benchId, 3, 12, 40)]);

    const res = await clone('thu', 'mon').expect(200);
    const data = (res.body as ApiSuccess<CloneResultData>).data;

    expect(data.day).toBe('thu');
    expect(data.copied).toBe(2);
    expect(data.skippedDuplicates).toBe(0);
    expect(data.skippedHidden).toBe(0);
    expect(data.exercises.map((e) => [e.name, e.sets, e.reps, e.weight])).toEqual([
      ['Bench Press', 3, 12, 40],
      ['Squat', 4, 8, 60],
      ['Row', 3, 10, null],
    ]);
    expect((await getDay('thu')).data.exercises.map((e) => e.name)).toEqual(['Bench Press', 'Squat', 'Row']);
  });

  it('creates the target day when it had no plan yet', async () => {
    await seedDay('mon', [entry(squatId, 4, 8, 60)]);

    const res = await clone('sat', 'mon').expect(200);

    expect((res.body as ApiSuccess<CloneResultData>).data.copied).toBe(1);
    expect((await getDay('sat')).data.exercises.map((e) => e.name)).toEqual(['Squat']);
  });

  it('skips exercises already in the target and hidden ones, and counts them', async () => {
    await seedDay('mon', [entry(squatId, 4, 8, 60), entry(hiddenId, 3, 10), entry(benchId, 3, 12, 50)]);
    await seedDay('thu', [entry(benchId, 2, 15, 30)]);

    const res = await clone('thu', 'mon').expect(200);
    const data = (res.body as ApiSuccess<CloneResultData>).data;

    expect(data.copied).toBe(1);
    expect(data.skippedDuplicates).toBe(1);
    expect(data.skippedHidden).toBe(1);
    // The target's own Bench Press is left exactly as it was.
    expect(data.exercises.map((e) => [e.name, e.sets, e.reps, e.weight])).toEqual([
      ['Bench Press', 2, 15, 30],
      ['Squat', 4, 8, 60],
    ]);
  });

  it('returns 200 with copied 0 when everything is already there', async () => {
    await seedDay('mon', [entry(squatId, 4, 8, 60)]);
    await seedDay('thu', [entry(squatId, 3, 5, 80)]);

    const data = ((await clone('thu', 'mon').expect(200)).body as ApiSuccess<CloneResultData>).data;

    expect(data.copied).toBe(0);
    expect(data.skippedDuplicates).toBe(1);
    expect(data.exercises).toHaveLength(1);
  });

  it('returns 200 with copied 0 when the source day is empty', async () => {
    const data = ((await clone('thu', 'mon').expect(200)).body as ApiSuccess<CloneResultData>).data;

    expect(data.copied).toBe(0);
    expect(data.exercises).toEqual([]);
  });

  it('makes independent copies: editing or deleting one never touches the source', async () => {
    await seedDay('mon', [entry(squatId, 4, 8, 60)]);
    const cloned = ((await clone('thu', 'mon').expect(200)).body as ApiSuccess<CloneResultData>).data.exercises[0];
    const source = (await getDay('mon')).data.exercises[0];
    expect(cloned.id).not.toBe(source.id);

    await request(app.getHttpServer()).patch(`/api/planner/thu/exercises/${cloned.id}`).send({ sets: 2 }).expect(200);
    await request(app.getHttpServer()).delete(`/api/planner/thu/exercises/${cloned.id}`).expect(204);

    expect((await getDay('mon')).data.exercises.map((e) => [e.name, e.sets])).toEqual([['Squat', 4]]);
  });

  it('rejects cloning a day into itself or an invalid day (400)', async () => {
    await clone('mon', 'mon').expect(400);
    await clone('mon', 'funday').expect(400);
    await clone('funday', 'mon').expect(400);
  });

  it("updates today's workout immediately, keeping DONE state", async () => {
    const today = weekdayIn(0);
    const source = weekdayIn(1);
    await seedDay(today, [entry(squatId, 4, 8, 60)]);
    await seedDay(source, [entry(benchId, 3, 12, 40)]);
    await request(app.getHttpServer()).patch(`/api/workout-sessions/today/exercises/${squatId.toString()}`).send({ isDone: true }).expect(200);

    await clone(today, source).expect(200);

    const workout = (await request(app.getHttpServer()).get('/api/workout-sessions/today').expect(200)).body as ApiSuccess<WorkoutDayData>;
    expect(workout.data.exercises.map((e) => [e.name, e.isDone])).toEqual([
      ['Squat', true],
      ['Bench Press', false],
    ]);
  });

  it("leaves today's one-time plan alone: the clone only changes the weekly plan", async () => {
    const today = weekdayIn(0);
    const source = weekdayIn(1);
    await seedDay(source, [entry(benchId, 3, 12, 40)]);
    await request(app.getHttpServer())
      .put(`/api/planner/dates/${dateStringIn(0)}`)
      .send({ exercises: [{ exerciseId: rowId.toString(), sets: 3, reps: 10 }] })
      .expect(200);

    await clone(today, source).expect(200);

    const workout = (await request(app.getHttpServer()).get('/api/workout-sessions/today').expect(200)).body as ApiSuccess<WorkoutDayData>;
    expect(workout.data.isOneTime).toBe(true);
    expect(workout.data.exercises.map((e) => e.name)).toEqual(['Row']);
    expect((await getDay(today)).data.exercises.map((e) => e.name)).toEqual(['Bench Press']);
  });
});
