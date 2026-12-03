import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/mongoose';
import { ApiSuccess } from '@shared-types';
import { e2eMongoUri } from './support/e2e-mongo-uri';
import { Connection, Types } from 'mongoose';
import request from 'supertest';
import { ObjectStorageService } from '../src/core/storage/object-storage.service';

/**
 * Story 06-04 — stands in for `R2ObjectStorageService` so this suite never
 * touches real Cloudflare R2, the same way every spec here uses
 * `mongodb-memory-server` instead of a real database. The client's actual
 * PUT to R2 happens entirely out of band from this backend (that's the
 * whole point of the presigned-URL flow) — an e2e test of *this* server
 * has no business simulating that wire request, so `simulateClientUpload`
 * stands in for it, the same way this suite never actually spins up a
 * webhook sender or SMTP server for anything else that's genuinely external.
 */
class FakeObjectStorageService implements ObjectStorageService {
  createdUploadUrls: { key: string; contentType: string }[] = [];
  deletedKeys: string[] = [];
  signedKeys: string[] = [];
  private uploadedSizes = new Map<string, number>();
  private counter = 0;

  async createUploadUrl(keyPrefix: string, contentType: string): Promise<{ key: string; uploadUrl: string }> {
    const key = `${keyPrefix}/fake-${++this.counter}`;
    this.createdUploadUrls.push({ key, contentType });
    return { key, uploadUrl: `https://fake-r2.example.com/upload/${key}` };
  }

  simulateClientUpload(key: string, sizeBytes = 1024): void {
    this.uploadedSizes.set(key, sizeBytes);
  }

  async confirmUpload(key: string): Promise<{ size: number }> {
    const size = this.uploadedSizes.get(key);
    if (size === undefined) throw new Error(`No object at key ${key}`);
    return { size };
  }

  /** Deterministic stand-in for a presigned GET URL; `signedKeys` records
   * each read so tests can assert URLs are minted at read time. */
  async createDownloadUrl(key: string): Promise<string> {
    this.signedKeys.push(key);
    return signedUrlFor(key);
  }

  async delete(key: string): Promise<void> {
    this.uploadedSizes.delete(key);
    this.deletedKeys.push(key);
  }

  reset(): void {
    this.createdUploadUrls = [];
    this.deletedKeys = [];
    this.signedKeys = [];
    this.uploadedSizes.clear();
  }
}

/** What `FakeObjectStorageService.createDownloadUrl` returns for `key`. */
function signedUrlFor(key: string): string {
  return `https://fake-r2.example.com/signed/${key}`;
}

interface TodayWorkoutExerciseData {
  id: string;
  exerciseId: string;
  name: string;
  isDone: boolean;
}

interface SkipAwareExercise extends TodayWorkoutExerciseData {
  status: 'open' | 'done' | 'skipped';
  skipReason: string | null;
}

interface TodayWorkoutSessionData {
  day: string;
  isRestDay: boolean;
  exercises: TodayWorkoutExerciseData[];
}

interface WorkoutSessionSummaryData {
  id: string;
  name: string;
  category: string;
  date: string;
  time: string;
  exerciseCount: number;
}

interface WorkoutSessionDetailData extends WorkoutSessionSummaryData {
  selfieUrl: string | null;
}

interface WorkoutDaySummaryData {
  date: string;
  isRestDay: boolean;
  isLogged: boolean;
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

// Story 07-01's Ledger tests — independent of the calendar date this suite
// happens to run on.
const WEEKDAY_FULL_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
function dateNDaysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
function dateObjNDaysAgo(n: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
}
function weekdayNameNDaysAgo(n: number): string {
  return WEEKDAY_FULL_NAMES[dateObjNDaysAgo(n).getDay()];
}
function dayOfWeekNDaysAgo(n: number): string {
  return JS_DAY_TO_DAY_OF_WEEK[dateObjNDaysAgo(n).getDay()];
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
  let connection: Connection;
  const fakeStorage = new FakeObjectStorageService();

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.MONGODB_URI = e2eMongoUri('thryve_test_workout_sessions');

    const { AppModule } = await import('../src/app.module');
    const { configureApp } = await import('../src/core/bootstrap');

    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(ObjectStorageService)
      .useValue(fakeStorage)
      .compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    connection = app.get<Connection>(getConnectionToken());
    await connection.asPromise();

    await connection.collection('exercises').insertMany([squatExercise, benchPressExercise]);
  }, 30000);

  afterAll(async () => {
    await app.close();
    delete process.env.MONGODB_URI;
  });

  afterEach(async () => {
    await connection.collection('planner').deleteMany({ day: todayDayOfWeek() });
    await connection.collection('workout_sessions').deleteMany({ date: todayDateString() });
    fakeStorage.reset();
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

  // Story 20-01 — skip an exercise with a required reason.
  describe('PUT/DELETE /api/workout-sessions/today/exercises/:exerciseId/skip', () => {
    const skipPath = (id: Types.ObjectId) => `/api/workout-sessions/today/exercises/${id.toString()}/skip`;
    const donePath = (id: Types.ObjectId) => `/api/workout-sessions/today/exercises/${id.toString()}`;

    beforeEach(async () => {
      await connection.collection('planner').insertOne({
        day: todayDayOfWeek(),
        entries: [
          { _id: new Types.ObjectId(), exerciseId: squatId, sets: 5, reps: 5, weight: 100, addedAt: new Date() },
          { _id: new Types.ObjectId(), exerciseId: benchPressId, sets: 3, reps: 10, weight: null, addedAt: new Date() },
        ],
      });
    });

    it('reports every exercise as open with no reason before anything happens', async () => {
      const res = await request(app.getHttpServer()).get('/api/workout-sessions/today').expect(200);
      expect(res.body.data.exercises.map((e: SkipAwareExercise) => [e.status, e.skipReason])).toEqual([
        ['open', null],
        ['open', null],
      ]);
    });

    it('skips an exercise with a trimmed reason, reflected on the next GET', async () => {
      const put = await request(app.getHttpServer()).put(skipPath(squatId)).send({ reason: '  knee sore  ' }).expect(200);
      expect(put.body.data).toMatchObject({ exerciseId: squatId.toString(), status: 'skipped', skipReason: 'knee sore', isDone: false });

      const res = await request(app.getHttpServer()).get('/api/workout-sessions/today').expect(200);
      const squat = res.body.data.exercises.find((e: SkipAwareExercise) => e.exerciseId === squatId.toString());
      expect(squat).toMatchObject({ status: 'skipped', skipReason: 'knee sore', isDone: false });
    });

    it('re-skipping replaces the reason (edit reason)', async () => {
      await request(app.getHttpServer()).put(skipPath(squatId)).send({ reason: 'knee sore' }).expect(200);
      const res = await request(app.getHttpServer()).put(skipPath(squatId)).send({ reason: 'no time' }).expect(200);
      expect(res.body.data.skipReason).toBe('no time');

      const doc = await connection.collection('workout_sessions').findOne({ date: todayDateString() });
      expect(doc?.skipped).toHaveLength(1);
    });

    it('stores the exercise name with the skip', async () => {
      await request(app.getHttpServer()).put(skipPath(squatId)).send({ reason: 'knee sore' }).expect(200);
      const doc = await connection.collection('workout_sessions').findOne({ date: todayDateString() });
      expect(doc?.skipped[0]).toMatchObject({ exerciseId: squatId.toString(), name: 'Squat / Max Effort', reason: 'knee sore' });
    });

    it('skipping a done exercise un-marks it done', async () => {
      await request(app.getHttpServer()).patch(donePath(squatId)).send({ isDone: true }).expect(200);
      await request(app.getHttpServer()).put(skipPath(squatId)).send({ reason: 'felt a twinge' }).expect(200);

      const res = await request(app.getHttpServer()).get('/api/workout-sessions/today').expect(200);
      const squat = res.body.data.exercises.find((e: SkipAwareExercise) => e.exerciseId === squatId.toString());
      expect(squat).toMatchObject({ isDone: false, status: 'skipped' });
    });

    it('marking a skipped exercise done clears the skip', async () => {
      await request(app.getHttpServer()).put(skipPath(squatId)).send({ reason: 'knee sore' }).expect(200);
      const patch = await request(app.getHttpServer()).patch(donePath(squatId)).send({ isDone: true }).expect(200);
      expect(patch.body.data).toMatchObject({ isDone: true, status: 'done', skipReason: null });

      const doc = await connection.collection('workout_sessions').findOne({ date: todayDateString() });
      expect(doc?.skipped).toEqual([]);
    });

    it('DELETE undoes a skip, back to open', async () => {
      await request(app.getHttpServer()).put(skipPath(squatId)).send({ reason: 'knee sore' }).expect(200);
      const del = await request(app.getHttpServer()).delete(skipPath(squatId)).expect(200);
      expect(del.body.data).toMatchObject({ status: 'open', skipReason: null, isDone: false });
    });

    it('DELETE on an exercise that was never skipped is a no-op', async () => {
      const del = await request(app.getHttpServer()).delete(skipPath(benchPressId)).expect(200);
      expect(del.body.data.status).toBe('open');
    });

    it.each([[{}], [{ reason: '' }], [{ reason: '   ' }], [{ reason: 42 }], [{ reason: 'x'.repeat(201) }]])(
      'returns 400 RFC 9457 Problem Details for an invalid reason (%j)',
      (body) => {
        return request(app.getHttpServer())
          .put(skipPath(squatId))
          .send(body)
          .expect(400)
          .expect('Content-Type', /application\/problem\+json/);
      },
    );

    it("returns 404 RFC 9457 Problem Details for an exercise not in today's plan", () => {
      return request(app.getHttpServer())
        .put(skipPath(new Types.ObjectId()))
        .send({ reason: 'knee sore' })
        .expect(404)
        .expect('Content-Type', /application\/problem\+json/);
    });

    it('allows completing once every exercise is done or skipped, returning skippedCount', async () => {
      await request(app.getHttpServer()).patch(donePath(squatId)).send({ isDone: true }).expect(200);
      await request(app.getHttpServer()).post('/api/workout-sessions/today/complete').expect(409);

      await request(app.getHttpServer()).put(skipPath(benchPressId)).send({ reason: 'no time' }).expect(200);
      const res = await request(app.getHttpServer()).post('/api/workout-sessions/today/complete').expect(201);
      expect(res.body.data).toMatchObject({ exerciseCount: 2, skippedCount: 1 });
    });

    it('allows completing a day where everything was skipped', async () => {
      await request(app.getHttpServer()).put(skipPath(squatId)).send({ reason: 'sick' }).expect(200);
      await request(app.getHttpServer()).put(skipPath(benchPressId)).send({ reason: 'sick' }).expect(200);
      const res = await request(app.getHttpServer()).post('/api/workout-sessions/today/complete').expect(201);
      expect(res.body.data).toMatchObject({ exerciseCount: 2, skippedCount: 2 });
    });

    it('re-blocks completion (409) after undoing a skip', async () => {
      await request(app.getHttpServer()).patch(donePath(squatId)).send({ isDone: true }).expect(200);
      await request(app.getHttpServer()).put(skipPath(benchPressId)).send({ reason: 'no time' }).expect(200);
      await request(app.getHttpServer()).post('/api/workout-sessions/today/complete').expect(201);

      await request(app.getHttpServer()).delete(skipPath(benchPressId)).expect(200);
      await request(app.getHttpServer()).post('/api/workout-sessions/today/complete').expect(409);
    });
  });

  // Story 06-04 — presigned-URL flow: POST .../upload-url mints a key + a
  // URL the client PUTs directly to R2 (out of scope for this backend's own
  // e2e suite — see FakeObjectStorageService's doc comment), then POST
  // .../confirm attaches the now-verified object to today's session.
  describe('POST /api/workout-sessions/today/selfie/upload-url + .../confirm', () => {
    async function uploadAndConfirm(sizeBytes = 1024): Promise<{ key: string; selfieUrl: string }> {
      const urlRes = await request(app.getHttpServer())
        .post('/api/workout-sessions/today/selfie/upload-url')
        .send({ contentType: 'image/jpeg' })
        .expect(201);
      const { key }: { uploadUrl: string; key: string } = urlRes.body.data;

      fakeStorage.simulateClientUpload(key, sizeBytes);

      const confirmRes = await request(app.getHttpServer()).post('/api/workout-sessions/today/selfie/confirm').send({ key }).expect(201);
      return { key, selfieUrl: (confirmRes.body as ApiSuccess<{ selfieUrl: string }>).data.selfieUrl };
    }

    // Criterion 1/3: available regardless of exercise-completion state —
    // no Planner/session document is seeded for today in this block.
    // Private bucket: served through a signed, expiring URL; only the key
    // is stored (a stored signed URL would stop working once it expires).
    it('confirms a selfie upload, stores only its key on a lazily-created session, and serves a signed URL', async () => {
      const { key, selfieUrl } = await uploadAndConfirm();

      expect(selfieUrl).toBe(signedUrlFor(key));
      expect(fakeStorage.createdUploadUrls).toEqual([{ key, contentType: 'image/jpeg' }]);

      const session = await connection.collection('workout_sessions').findOne({ date: todayDateString() });
      expect(session?.selfieKey).toBe(key);
      expect(session).not.toHaveProperty('selfieUrl');
    });

    // Criterion 4: re-capturing replaces the prior selfie and deletes the
    // old object from storage — never orphaned, never kept alongside the new one.
    it('replaces the previous selfie on a second capture, deleting the old object from storage', async () => {
      const first = await uploadAndConfirm();
      const second = await uploadAndConfirm();

      expect(second.selfieUrl).not.toBe(first.selfieUrl);
      expect(fakeStorage.deletedKeys).toEqual([first.key]);

      const session = await connection.collection('workout_sessions').findOne({ date: todayDateString() });
      expect(session?.selfieKey).toBe(second.key);
    });

    // Criterion 4/5: reflected on the Completion Summary once the workout is completed.
    it('shows up on the Completion Summary once the workout is completed', async () => {
      await connection.collection('planner').insertOne({
        day: todayDayOfWeek(),
        entries: [{ _id: new Types.ObjectId(), exerciseId: squatId, sets: 5, reps: 5, weight: 100, addedAt: new Date() }],
      });
      const { selfieUrl } = await uploadAndConfirm();
      await request(app.getHttpServer()).patch(`/api/workout-sessions/today/exercises/${squatId.toString()}`).send({ isDone: true }).expect(200);

      const res = await request(app.getHttpServer()).post('/api/workout-sessions/today/complete').expect(201);
      const body: ApiSuccess<{ exerciseCount: number; selfieUrl: string | null }> = res.body;

      expect(body.data.selfieUrl).toBe(selfieUrl);
    });

    // Today's Exercise List shows the attached selfie whenever it's opened —
    // not only right after taking it — so GET /today carries it too, signed
    // on read like everywhere else.
    it('includes today\'s selfie in GET /today as a signed URL once one is attached', async () => {
      const { key } = await uploadAndConfirm();

      const res = await request(app.getHttpServer()).get('/api/workout-sessions/today').expect(200);
      expect((res.body as ApiSuccess<{ selfieUrl: string | null }>).data.selfieUrl).toBe(signedUrlFor(key));
    });

    // Criterion 5: nothing mentions a selfie until one is taken.
    it('returns a null selfieUrl from GET /today before any selfie is taken', async () => {
      const res = await request(app.getHttpServer()).get('/api/workout-sessions/today').expect(200);
      expect((res.body as ApiSuccess<{ selfieUrl: string | null }>).data.selfieUrl).toBeNull();
    });

    it('returns 400 RFC 9457 Problem Details for an unsupported content type', () => {
      return request(app.getHttpServer())
        .post('/api/workout-sessions/today/selfie/upload-url')
        .send({ contentType: 'text/plain' })
        .expect(400)
        .expect('Content-Type', /application\/problem\+json/);
    });

    it('returns 404 RFC 9457 Problem Details when confirming a key that was never actually uploaded', () => {
      return request(app.getHttpServer())
        .post('/api/workout-sessions/today/selfie/confirm')
        .send({ key: 'selfies/never-uploaded' })
        .expect(404)
        .expect('Content-Type', /application\/problem\+json/);
    });

    it('returns 400 RFC 9457 Problem Details when the confirm key is missing', () => {
      return request(app.getHttpServer())
        .post('/api/workout-sessions/today/selfie/confirm')
        .send({})
        .expect(400)
        .expect('Content-Type', /application\/problem\+json/);
    });

    // Criterion "validate size" — enforced post-hoc here since a plain
    // presigned PUT URL can't cap size up front; the oversized object is
    // deleted rather than left orphaned in the bucket.
    it('returns 400 RFC 9457 Problem Details and deletes the object when it exceeds the 10MB size limit', async () => {
      const urlRes = await request(app.getHttpServer())
        .post('/api/workout-sessions/today/selfie/upload-url')
        .send({ contentType: 'image/jpeg' })
        .expect(201);
      const { key }: { key: string } = urlRes.body.data;
      fakeStorage.simulateClientUpload(key, 10 * 1024 * 1024 + 1);

      await request(app.getHttpServer())
        .post('/api/workout-sessions/today/selfie/confirm')
        .send({ key })
        .expect(400)
        .expect('Content-Type', /application\/problem\+json/);

      expect(fakeStorage.deletedKeys).toEqual([key]);
      const session = await connection.collection('workout_sessions').findOne({ date: todayDateString() });
      expect(session?.selfieKey ?? null).toBeNull();
    });
  });

  // Shared by 07-01 and 07-02's `describe` blocks below.
  async function seedCompletedSession(
    daysAgo: number,
    doneExerciseIds: string[],
    selfieKey: string | null = null,
    skipped?: { exerciseId: string; name: string; reason: string; skippedAt: Date }[],
  ): Promise<Types.ObjectId> {
    const result = await connection.collection('workout_sessions').insertOne({
      date: dateNDaysAgo(daysAgo),
      doneExerciseIds,
      completedAt: new Date(),
      selfieKey,
      ...(skipped ? { skipped } : {}),
    });
    return result.insertedId;
  }

  // Story 07-01
  describe('GET /api/workout-sessions', () => {
    afterEach(async () => {
      // The outer suite's afterEach only clears *today's* workout_sessions
      // doc — this block seeds several past dates directly, which need
      // their own cleanup so tests here don't leak into each other.
      await connection.collection('workout_sessions').deleteMany({ date: { $ne: todayDateString() } });
    });

    // Criterion 1
    it("excludes today's session and returns a completed past session with name/category/date/exerciseCount", async () => {
      await seedCompletedSession(0, [squatId.toString()]); // today — must not appear
      await seedCompletedSession(1, [squatId.toString(), benchPressId.toString()]);

      const res = await request(app.getHttpServer()).get('/api/workout-sessions').expect(200);
      const body: ApiSuccess<WorkoutSessionSummaryData[]> = res.body;

      expect(body.data).toHaveLength(1);
      expect(body.data[0]).toMatchObject({
        name: `${weekdayNameNDaysAgo(1)} Workout`,
        category: 'STRENGTH',
        date: dateNDaysAgo(1),
        exerciseCount: 2,
      });
      expect((res.body as { meta: { pagination: { totalItems: number } } }).meta.pagination.totalItems).toBe(1);
    });

    // Criterion 1: a session that was never actually completed shouldn't
    // show up as a logged workout.
    it('excludes a session that has no completedAt (never finished)', async () => {
      await connection.collection('workout_sessions').insertOne({
        date: dateNDaysAgo(2),
        doneExerciseIds: [squatId.toString()],
        completedAt: null,
        selfieKey: null,
      });

      const res = await request(app.getHttpServer()).get('/api/workout-sessions').expect(200);
      expect((res.body as ApiSuccess<WorkoutSessionSummaryData[]>).data).toEqual([]);
    });

    // Criterion 3 (backend side): most-recent-first sort order is what lets
    // the client treat the first row as "the emphasized one."
    it('returns sessions most-recent-first', async () => {
      await seedCompletedSession(3, [squatId.toString()]);
      await seedCompletedSession(1, [squatId.toString()]);
      await seedCompletedSession(2, [squatId.toString()]);

      const res = await request(app.getHttpServer()).get('/api/workout-sessions').expect(200);
      const dates = (res.body as ApiSuccess<WorkoutSessionSummaryData[]>).data.map((s) => s.date);
      expect(dates).toEqual([dateNDaysAgo(1), dateNDaysAgo(2), dateNDaysAgo(3)]);
    });

    // Criterion 2: search narrows by the row's own (derived) name.
    it('search filters by the derived workout name', async () => {
      for (let daysAgo = 1; daysAgo <= 7; daysAgo++) {
        await seedCompletedSession(daysAgo, [squatId.toString()]);
      }
      const targetDaysAgo = 3;
      const targetName = weekdayNameNDaysAgo(targetDaysAgo);

      const res = await request(app.getHttpServer())
        .get('/api/workout-sessions')
        .query({ search: targetName.toLowerCase(), limit: 20 })
        .expect(200);
      const body: ApiSuccess<WorkoutSessionSummaryData[]> = res.body;

      expect(body.data).toHaveLength(1);
      expect(body.data[0].date).toBe(dateNDaysAgo(targetDaysAgo));
    });

    // Criterion 2: date-range filter narrows correctly.
    it('date-range filter (from/to) narrows to the inclusive window', async () => {
      for (let daysAgo = 1; daysAgo <= 7; daysAgo++) {
        await seedCompletedSession(daysAgo, [squatId.toString()]);
      }

      const res = await request(app.getHttpServer())
        .get('/api/workout-sessions')
        .query({ from: dateNDaysAgo(5), to: dateNDaysAgo(3), limit: 20 })
        .expect(200);
      const dates = (res.body as ApiSuccess<WorkoutSessionSummaryData[]>).data.map((s) => s.date);

      expect(dates).toEqual([dateNDaysAgo(3), dateNDaysAgo(4), dateNDaysAgo(5)]);
    });

    // Criterion 4: paginates rather than returning everything at once.
    it('paginates via page/limit rather than returning every result', async () => {
      for (let daysAgo = 1; daysAgo <= 5; daysAgo++) {
        await seedCompletedSession(daysAgo, [squatId.toString()]);
      }

      const res = await request(app.getHttpServer()).get('/api/workout-sessions').query({ page: 1, limit: 2 }).expect(200);
      const body = res.body as { data: WorkoutSessionSummaryData[]; meta: { pagination: Record<string, number> } };

      expect(body.data).toHaveLength(2);
      expect(body.meta.pagination).toEqual({ totalItems: 5, itemsPerPage: 2, totalPages: 3, currentPage: 1 });
    });

    it('rejects an invalid "from" date with 400 RFC 9457 Problem Details', () => {
      return request(app.getHttpServer())
        .get('/api/workout-sessions')
        .query({ from: 'not-a-date' })
        .expect(400)
        .expect('Content-Type', /application\/problem\+json/);
    });
  });

  // Story 07-02
  describe('GET /api/workout-sessions/:id', () => {
    afterEach(async () => {
      await connection.collection('workout_sessions').deleteMany({ date: { $ne: todayDateString() } });
    });

    // Criterion 2
    it('returns session detail with Exercise Count and a null selfieUrl when none was taken', async () => {
      const id = await seedCompletedSession(1, [squatId.toString(), benchPressId.toString()]);

      const res = await request(app.getHttpServer()).get(`/api/workout-sessions/${id.toString()}`).expect(200);
      const body: ApiSuccess<WorkoutSessionDetailData> = res.body;

      expect(body.data).toMatchObject({
        id: id.toString(),
        name: `${weekdayNameNDaysAgo(1)} Workout`,
        category: 'STRENGTH',
        date: dateNDaysAgo(1),
        exerciseCount: 2,
        selfieUrl: null,
      });
    });

    // Story 20-01, Criterion 5 — the diary lists skips with their reasons;
    // a session from before skipping existed reads as none skipped.
    it('lists skipped exercises with their reasons, and skippedCount', async () => {
      const id = await seedCompletedSession(1, [squatId.toString()], null, [
        { exerciseId: benchPressId.toString(), name: 'Bench Press', reason: 'shoulder ache', skippedAt: new Date() },
      ]);

      const res = await request(app.getHttpServer()).get(`/api/workout-sessions/${id.toString()}`).expect(200);
      expect(res.body.data).toMatchObject({
        exerciseCount: 1,
        skippedCount: 1,
        skipped: [{ exerciseId: benchPressId.toString(), name: 'Bench Press', reason: 'shoulder ache' }],
      });
    });

    it('reports no skips for a session stored before skipping existed', async () => {
      const id = await seedCompletedSession(1, [squatId.toString()]);
      const res = await request(app.getHttpServer()).get(`/api/workout-sessions/${id.toString()}`).expect(200);
      expect(res.body.data).toMatchObject({ skippedCount: 0, skipped: [] });
    });

    // Criterion 2
    it('returns a signed selfieUrl, minted on read, when one was taken that session', async () => {
      const id = await seedCompletedSession(2, [squatId.toString()], 'selfies/abc');

      const res = await request(app.getHttpServer()).get(`/api/workout-sessions/${id.toString()}`).expect(200);
      expect((res.body as ApiSuccess<WorkoutSessionDetailData>).data.selfieUrl).toBe(signedUrlFor('selfies/abc'));
      expect(fakeStorage.signedKeys).toContain('selfies/abc');
    });

    it('returns 404 RFC 9457 Problem Details for an unknown id', () => {
      return request(app.getHttpServer())
        .get(`/api/workout-sessions/${new Types.ObjectId().toString()}`)
        .expect(404)
        .expect('Content-Type', /application\/problem\+json/);
    });

    it('returns 404 RFC 9457 Problem Details for a malformed id', () => {
      return request(app.getHttpServer()).get('/api/workout-sessions/not-a-valid-id').expect(404).expect('Content-Type', /application\/problem\+json/);
    });

    // A session document can exist (e.g. a selfie taken mid-workout) without
    // ever having been completed — that's not yet a logged historical entry.
    it('returns 404 for a session that was never actually completed', async () => {
      const result = await connection.collection('workout_sessions').insertOne({
        date: dateNDaysAgo(3),
        doneExerciseIds: [],
        completedAt: null,
        selfieKey: null,
      });

      return request(app.getHttpServer())
        .get(`/api/workout-sessions/${result.insertedId.toString()}`)
        .expect(404)
        .expect('Content-Type', /application\/problem\+json/);
    });
  });

  // Story 08-02
  describe('GET /api/workout-sessions/week-summary', () => {
    afterEach(async () => {
      // The outer suite's own afterEach already clears *today's*
      // planner/workout_sessions docs — this block additionally seeds
      // yesterday's and the day-before's, which need their own cleanup.
      await connection.collection('planner').deleteMany({ day: { $in: [dayOfWeekNDaysAgo(1), dayOfWeekNDaysAgo(2)] } });
      await connection.collection('workout_sessions').deleteMany({ date: { $ne: todayDateString() } });
    });

    // Criteria 2/3
    it('distinguishes a rest day, a logged day, and a scheduled-but-unlogged day', async () => {
      // 2 days ago: scheduled and completed.
      await connection.collection('planner').insertOne({
        day: dayOfWeekNDaysAgo(2),
        entries: [{ _id: new Types.ObjectId(), exerciseId: squatId, sets: 3, reps: 10, weight: null, addedAt: new Date() }],
      });
      await connection.collection('workout_sessions').insertOne({
        date: dateNDaysAgo(2),
        doneExerciseIds: [squatId.toString()],
        completedAt: new Date(),
        selfieKey: null,
      });

      // 1 day ago: no Planner entries at all — a genuine rest day.

      // Today: scheduled but not yet completed.
      await connection.collection('planner').insertOne({
        day: dayOfWeekNDaysAgo(0),
        entries: [{ _id: new Types.ObjectId(), exerciseId: squatId, sets: 3, reps: 10, weight: null, addedAt: new Date() }],
      });

      const res = await request(app.getHttpServer())
        .get('/api/workout-sessions/week-summary')
        .query({ from: dateNDaysAgo(2), to: dateNDaysAgo(0) })
        .expect(200);
      const body: ApiSuccess<WorkoutDaySummaryData[]> = res.body;

      expect(body.data).toEqual([
        { date: dateNDaysAgo(2), isRestDay: false, isLogged: true },
        { date: dateNDaysAgo(1), isRestDay: true, isLogged: false },
        { date: dateNDaysAgo(0), isRestDay: false, isLogged: false },
      ]);
    });

    it('does not treat a session document with no completedAt as logged', async () => {
      await connection.collection('planner').insertOne({
        day: dayOfWeekNDaysAgo(1),
        entries: [{ _id: new Types.ObjectId(), exerciseId: squatId, sets: 3, reps: 10, weight: null, addedAt: new Date() }],
      });
      await connection.collection('workout_sessions').insertOne({
        date: dateNDaysAgo(1),
        doneExerciseIds: [],
        completedAt: null,
        selfieKey: null,
      });

      const res = await request(app.getHttpServer())
        .get('/api/workout-sessions/week-summary')
        .query({ from: dateNDaysAgo(1), to: dateNDaysAgo(1) })
        .expect(200);

      expect((res.body as ApiSuccess<WorkoutDaySummaryData[]>).data).toEqual([{ date: dateNDaysAgo(1), isRestDay: false, isLogged: false }]);
    });

    it('rejects when "to" is before "from" with 400 RFC 9457 Problem Details', () => {
      return request(app.getHttpServer())
        .get('/api/workout-sessions/week-summary')
        .query({ from: dateNDaysAgo(0), to: dateNDaysAgo(2) })
        .expect(400)
        .expect('Content-Type', /application\/problem\+json/);
    });

    it('rejects an invalid date value with 400 RFC 9457 Problem Details', () => {
      return request(app.getHttpServer())
        .get('/api/workout-sessions/week-summary')
        .query({ from: 'not-a-date', to: dateNDaysAgo(0) })
        .expect(400)
        .expect('Content-Type', /application\/problem\+json/);
    });
  });

  // Story 08-03 — any calendar day's workout, for the Dashboard strip's
  // tappable days. Same shape as GET /today; read-only.
  describe('GET /api/workout-sessions/day/:date', () => {
    // Past (2 days ago), future (2 days ahead) and a rest day (3 days ago)
    // are always three different weekdays, and none of them is today's.
    const pastDaysAgo = 2;
    const futureDaysAgo = -2;
    const restDaysAgo = 3;

    afterEach(async () => {
      await connection.collection('planner').deleteMany({
        day: { $in: [dayOfWeekNDaysAgo(pastDaysAgo), dayOfWeekNDaysAgo(futureDaysAgo), dayOfWeekNDaysAgo(restDaysAgo)] },
      });
      await connection.collection('workout_sessions').deleteMany({ date: { $ne: todayDateString() } });
    });

    async function planDay(daysAgo: number): Promise<void> {
      await connection.collection('planner').insertOne({
        day: dayOfWeekNDaysAgo(daysAgo),
        entries: [
          { _id: new Types.ObjectId(), exerciseId: squatId, sets: 5, reps: 5, weight: 100, addedAt: new Date() },
          { _id: new Types.ObjectId(), exerciseId: benchPressId, sets: 3, reps: 8, weight: 60, addedAt: new Date() },
        ],
      });
    }

    // Criterion 4: a past day's planned exercises carry that day's own done
    // status, plus its selfie (signed on read).
    it("returns a past day's planned exercises with that day's done status and selfie", async () => {
      await planDay(pastDaysAgo);
      await connection.collection('workout_sessions').insertOne({
        date: dateNDaysAgo(pastDaysAgo),
        doneExerciseIds: [squatId.toString()],
        completedAt: null,
        selfieKey: 'selfies/past',
      });

      const res = await request(app.getHttpServer()).get(`/api/workout-sessions/day/${dateNDaysAgo(pastDaysAgo)}`).expect(200);
      const body: ApiSuccess<{ day: string; isRestDay: boolean; exercises: TodayWorkoutExerciseData[]; selfieUrl: string | null }> = res.body;

      expect(body.data.day).toBe(dayOfWeekNDaysAgo(pastDaysAgo));
      expect(body.data.isRestDay).toBe(false);
      expect(body.data.exercises.map((e) => [e.exerciseId, e.isDone])).toEqual([
        [squatId.toString(), true],
        [benchPressId.toString(), false],
      ]);
      expect(body.data.selfieUrl).toBe(signedUrlFor('selfies/past'));
    });

    // Story 20-01, Criterion 4 — a past day shows each exercise's skip.
    it("returns a past day's skipped exercise with its reason", async () => {
      await planDay(pastDaysAgo);
      await connection.collection('workout_sessions').insertOne({
        date: dateNDaysAgo(pastDaysAgo),
        doneExerciseIds: [squatId.toString()],
        skipped: [{ exerciseId: benchPressId.toString(), name: 'Bench Press', reason: 'gym closed early', skippedAt: new Date() }],
        completedAt: new Date(),
        selfieKey: null,
      });

      const res = await request(app.getHttpServer()).get(`/api/workout-sessions/day/${dateNDaysAgo(pastDaysAgo)}`).expect(200);
      expect(res.body.data.exercises.map((e: SkipAwareExercise) => [e.status, e.skipReason])).toEqual([
        ['done', null],
        ['skipped', 'gym closed early'],
      ]);
    });

    // Criterion 5: nothing has happened on a future day yet.
    it("returns a future day's planned exercises, none done, no selfie", async () => {
      await planDay(futureDaysAgo);

      const res = await request(app.getHttpServer()).get(`/api/workout-sessions/day/${dateNDaysAgo(futureDaysAgo)}`).expect(200);
      const body: ApiSuccess<{ day: string; exercises: TodayWorkoutExerciseData[]; selfieUrl: string | null }> = res.body;

      expect(body.data.day).toBe(dayOfWeekNDaysAgo(futureDaysAgo));
      expect(body.data.exercises).toHaveLength(2);
      expect(body.data.exercises.every((e) => !e.isDone)).toBe(true);
      expect(body.data.selfieUrl).toBeNull();
    });

    // Criterion 7
    it('returns a rest day as isRestDay with no exercises', async () => {
      const res = await request(app.getHttpServer()).get(`/api/workout-sessions/day/${dateNDaysAgo(restDaysAgo)}`).expect(200);

      expect(res.body.data.isRestDay).toBe(true);
      expect(res.body.data.exercises).toEqual([]);
    });

    // Criterion 2: today through this endpoint is exactly GET /today.
    it("returns the same as GET /today for today's date", async () => {
      await connection.collection('planner').insertOne({
        day: todayDayOfWeek(),
        entries: [{ _id: new Types.ObjectId(), exerciseId: squatId, sets: 5, reps: 5, weight: 100, addedAt: new Date() }],
      });

      const byDate = await request(app.getHttpServer()).get(`/api/workout-sessions/day/${todayDateString()}`).expect(200);
      const today = await request(app.getHttpServer()).get('/api/workout-sessions/today').expect(200);

      expect(byDate.body.data).toEqual(today.body.data);
    });

    it.each(['not-a-date', '2026-13-01', '2026-02-30', '2026-9-1'])('returns 400 RFC 9457 Problem Details for an invalid date (%s)', (date) => {
      return request(app.getHttpServer())
        .get(`/api/workout-sessions/day/${date}`)
        .expect(400)
        .expect('Content-Type', /application\/problem\+json/);
    });
  });
});
