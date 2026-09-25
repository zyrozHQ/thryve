import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/mongoose';
import { ApiSuccess } from '@shared-types';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { Connection, Types } from 'mongoose';
import request from 'supertest';

interface TodayWorkoutExerciseData {
  id: string;
  exerciseId: string;
  name: string;
  isDone: boolean;
}

interface TodayWorkoutSessionData {
  day: string;
  isRestDay: boolean;
  exercises: TodayWorkoutExerciseData[];
}

// Mirrors the backend's own `dayOfWeekFor`/`todayDateString` — the test
// needs to seed whatever day/date the server itself resolves "today" to,
// whatever day this actually runs on.
const JS_DAY_TO_DAY_OF_WEEK = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
function todayDayOfWeek(): string {
  return JS_DAY_TO_DAY_OF_WEEK[new Date().getDay()];
}
function todayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const squatId = new Types.ObjectId();
const benchPressId = new Types.ObjectId();

const squatExercise = {
  _id: squatId,
  name: 'Squat / Max Effort',
  equipments: ['Barbell'],
  bodyParts: ['Legs'],
  exerciseType: 'Strength',
  sortPriority: 1,
  relatedExercises: [],
  deletedAt: null,
};

const benchPressExercise = {
  _id: benchPressId,
  name: 'Bench Press',
  equipments: ['Barbell'],
  bodyParts: ['Chest'],
  exerciseType: 'Strength',
  sortPriority: 2,
  relatedExercises: [],
  deletedAt: null,
};

describe('WorkoutSessions (e2e)', () => {
  let app: INestApplication;
  let mongod: MongoMemoryServer;
  let connection: Connection;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    process.env.NODE_ENV = 'test';
    process.env.MONGODB_URI = mongod.getUri('thryve_test');

    const { AppModule } = await import('../src/app.module');
    const { configureApp } = await import('../src/core/bootstrap');

    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    connection = app.get<Connection>(getConnectionToken());
    await connection.asPromise();

    await connection.collection('exercises').insertMany([squatExercise, benchPressExercise]);
  }, 30000);

  afterAll(async () => {
    await app.close();
    await mongod.stop();
    delete process.env.MONGODB_URI;
  });

  afterEach(async () => {
    await connection.collection('planner').deleteMany({ day: todayDayOfWeek() });
    await connection.collection('workout_sessions').deleteMany({ date: todayDateString() });
  });

  // Criterion 1 (exerciseCount, via exercises.length) / Criterion 3 (day)
  it("GET /api/workout-sessions/today reflects today's real Planner entries, resolved with isDone", async () => {
    await connection.collection('planner').insertOne({
      day: todayDayOfWeek(),
      entries: [
        { _id: new Types.ObjectId(), exerciseId: squatId, sets: 5, reps: 5, weight: 100, addedAt: new Date() },
        { _id: new Types.ObjectId(), exerciseId: benchPressId, sets: 3, reps: 10, weight: null, addedAt: new Date() },
      ],
    });

    const res = await request(app.getHttpServer()).get('/api/workout-sessions/today').expect(200);
    const body: ApiSuccess<TodayWorkoutSessionData> = res.body;

    expect(body.data.day).toBe(todayDayOfWeek());
    expect(body.data.isRestDay).toBe(false);
    expect(body.data.exercises).toHaveLength(2);
    expect(body.data.exercises.every((e) => e.isDone === false)).toBe(true);
    expect(body.data.exercises.map((e) => e.name)).toEqual(['Squat / Max Effort', 'Bench Press']);
  });

  // Criterion 4: a rest day (no Planner entry for today).
  it('GET /api/workout-sessions/today reports a rest day when nothing is planned for today', async () => {
    const res = await request(app.getHttpServer()).get('/api/workout-sessions/today').expect(200);
    const body: ApiSuccess<TodayWorkoutSessionData> = res.body;

    expect(body.data.day).toBe(todayDayOfWeek());
    expect(body.data.isRestDay).toBe(true);
    expect(body.data.exercises).toEqual([]);
  });

  it('GET /api/workout-sessions/today treats an empty (but existing) Planner day as a rest day too', async () => {
    await connection.collection('planner').insertOne({ day: todayDayOfWeek(), entries: [] });

    const res = await request(app.getHttpServer()).get('/api/workout-sessions/today').expect(200);
    const body: ApiSuccess<TodayWorkoutSessionData> = res.body;

    expect(body.data.isRestDay).toBe(true);
    expect(body.data.exercises).toEqual([]);
  });

  // Story 06-02
  describe('PATCH /api/workout-sessions/today/exercises/:exerciseId', () => {
    beforeEach(async () => {
      await connection.collection('planner').insertOne({
        day: todayDayOfWeek(),
        entries: [
          { _id: new Types.ObjectId(), exerciseId: squatId, sets: 5, reps: 5, weight: 100, addedAt: new Date() },
          { _id: new Types.ObjectId(), exerciseId: benchPressId, sets: 3, reps: 10, weight: null, addedAt: new Date() },
        ],
      });
    });

    // Criterion 1
    it('marks an exercise done, reflected on the next GET', async () => {
      const patchRes = await request(app.getHttpServer())
        .patch(`/api/workout-sessions/today/exercises/${squatId.toString()}`)
        .send({ isDone: true })
        .expect(200);
      const patchBody: ApiSuccess<TodayWorkoutExerciseData> = patchRes.body;
      expect(patchBody.data.isDone).toBe(true);

      const getRes = await request(app.getHttpServer()).get('/api/workout-sessions/today').expect(200);
      const getBody: ApiSuccess<TodayWorkoutSessionData> = getRes.body;
      const squat = getBody.data.exercises.find((e) => e.exerciseId === squatId.toString());
      expect(squat?.isDone).toBe(true);
    });

    // Criterion 1: reversible, any number of times, same day.
    it('un-marks and re-marks the same exercise repeatedly, same day', async () => {
      const path = `/api/workout-sessions/today/exercises/${squatId.toString()}`;

      await request(app.getHttpServer()).patch(path).send({ isDone: true }).expect(200);
      const unmarked = await request(app.getHttpServer()).patch(path).send({ isDone: false }).expect(200);
      expect((unmarked.body as ApiSuccess<TodayWorkoutExerciseData>).data.isDone).toBe(false);
      const remarked = await request(app.getHttpServer()).patch(path).send({ isDone: true }).expect(200);
      expect((remarked.body as ApiSuccess<TodayWorkoutExerciseData>).data.isDone).toBe(true);
    });

    // Idempotent: marking an already-done exercise done again is a no-op,
    // not an error.
    it('marking an already-done exercise done again is idempotent', async () => {
      const path = `/api/workout-sessions/today/exercises/${squatId.toString()}`;
      await request(app.getHttpServer()).patch(path).send({ isDone: true }).expect(200);

      const res = await request(app.getHttpServer()).patch(path).send({ isDone: true }).expect(200);
      expect((res.body as ApiSuccess<TodayWorkoutExerciseData>).data.isDone).toBe(true);
    });

    // Criterion 2
    it("toggling one exercise doesn't affect another's done state", async () => {
      await request(app.getHttpServer())
        .patch(`/api/workout-sessions/today/exercises/${squatId.toString()}`)
        .send({ isDone: true })
        .expect(200);

      const res = await request(app.getHttpServer()).get('/api/workout-sessions/today').expect(200);
      const body: ApiSuccess<TodayWorkoutSessionData> = res.body;
      const benchPress = body.data.exercises.find((e) => e.exerciseId === benchPressId.toString());
      expect(benchPress?.isDone).toBe(false);
    });

    it("returns 404 RFC 9457 Problem Details for an exerciseId not in today's plan", () => {
      return request(app.getHttpServer())
        .patch(`/api/workout-sessions/today/exercises/${new Types.ObjectId().toString()}`)
        .send({ isDone: true })
        .expect(404)
        .expect('Content-Type', /application\/problem\+json/);
    });

    it('returns 400 RFC 9457 Problem Details when isDone is missing/not a boolean', () => {
      return request(app.getHttpServer())
        .patch(`/api/workout-sessions/today/exercises/${squatId.toString()}`)
        .send({ isDone: 'yes' })
        .expect(400)
        .expect('Content-Type', /application\/problem\+json/);
    });
  });

  // Story 06-05
  describe('POST /api/workout-sessions/today/complete', () => {
    beforeEach(async () => {
      await connection.collection('planner').insertOne({
        day: todayDayOfWeek(),
        entries: [
          { _id: new Types.ObjectId(), exerciseId: squatId, sets: 5, reps: 5, weight: 100, addedAt: new Date() },
          { _id: new Types.ObjectId(), exerciseId: benchPressId, sets: 3, reps: 10, weight: null, addedAt: new Date() },
        ],
      });
    });

    // Criterion 1
    it('rejects with 409 RFC 9457 Problem Details when not every exercise is done', async () => {
      await request(app.getHttpServer())
        .patch(`/api/workout-sessions/today/exercises/${squatId.toString()}`)
        .send({ isDone: true })
        .expect(200);

      return request(app.getHttpServer())
        .post('/api/workout-sessions/today/complete')
        .expect(409)
        .expect('Content-Type', /application\/problem\+json/);
    });

    // Criterion 3
    it('succeeds with 201 once every exercise is done, returning Exercise Count and no selfie', async () => {
      await request(app.getHttpServer()).patch(`/api/workout-sessions/today/exercises/${squatId.toString()}`).send({ isDone: true }).expect(200);
      await request(app.getHttpServer()).patch(`/api/workout-sessions/today/exercises/${benchPressId.toString()}`).send({ isDone: true }).expect(200);

      const res = await request(app.getHttpServer()).post('/api/workout-sessions/today/complete').expect(201);
      const body: ApiSuccess<{ exerciseCount: number; selfieUrl: string | null }> = res.body;

      expect(body.data.exerciseCount).toBe(2);
      expect(body.data.selfieUrl).toBeNull();
    });

    // Criterion 2 (server-side re-check, never trusting client state)
    it('re-disables (409) immediately after un-marking one exercise post-completion', async () => {
      await request(app.getHttpServer()).patch(`/api/workout-sessions/today/exercises/${squatId.toString()}`).send({ isDone: true }).expect(200);
      await request(app.getHttpServer()).patch(`/api/workout-sessions/today/exercises/${benchPressId.toString()}`).send({ isDone: true }).expect(200);
      await request(app.getHttpServer()).post('/api/workout-sessions/today/complete').expect(201);

      await request(app.getHttpServer()).patch(`/api/workout-sessions/today/exercises/${squatId.toString()}`).send({ isDone: false }).expect(200);

      return request(app.getHttpServer())
        .post('/api/workout-sessions/today/complete')
        .expect(409)
        .expect('Content-Type', /application\/problem\+json/);
    });

    // Criterion 5: re-completing after edits updates the same entry —
    // never a duplicate.
    it('re-completing after an edit cycle never creates a second session document for the same date', async () => {
      const markAllDone = () =>
        Promise.all([
          request(app.getHttpServer()).patch(`/api/workout-sessions/today/exercises/${squatId.toString()}`).send({ isDone: true }),
          request(app.getHttpServer()).patch(`/api/workout-sessions/today/exercises/${benchPressId.toString()}`).send({ isDone: true }),
        ]);

      await markAllDone();
      await request(app.getHttpServer()).post('/api/workout-sessions/today/complete').expect(201);

      await request(app.getHttpServer()).patch(`/api/workout-sessions/today/exercises/${squatId.toString()}`).send({ isDone: false }).expect(200);
      await markAllDone();
      await request(app.getHttpServer()).post('/api/workout-sessions/today/complete').expect(201);

      const count = await connection.collection('workout_sessions').countDocuments({ date: todayDateString() });
      expect(count).toBe(1);
    });

    it('rejects with 400 RFC 9457 Problem Details when nothing is planned for today', async () => {
      await connection.collection('planner').deleteMany({ day: todayDayOfWeek() });

      return request(app.getHttpServer())
        .post('/api/workout-sessions/today/complete')
        .expect(400)
        .expect('Content-Type', /application\/problem\+json/);
    });
  });
});
