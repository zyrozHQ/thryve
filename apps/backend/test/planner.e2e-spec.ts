import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/mongoose';
import { ApiSuccess } from '@shared-types';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { Connection, Types } from 'mongoose';
import request from 'supertest';

interface PlannerEntryData {
  id: string;
  exerciseId: string;
  name: string;
  imageUrl?: string;
  sets: number;
  reps: number;
  weight: number | null;
}

interface PlannerDayData {
  day: string;
  exercises: PlannerEntryData[];
}

const ALL_DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

const squatId = new Types.ObjectId();
const benchPressId = new Types.ObjectId();

const squatExercise = {
  _id: squatId,
  name: 'Squat / Max Effort',
  imageUrl: 'https://example.com/squat.jpg',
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

describe('Planner (e2e)', () => {
  let app: INestApplication;
  let mongod: MongoMemoryServer;
  let connection: Connection;
  let monSquatEntryId: Types.ObjectId;
  let monBenchPressEntryId: Types.ObjectId;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    // See health.e2e-spec.ts for why env vars must be set — and AppModule
    // imported — dynamically, before any static top-level import runs.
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
    // Entries need an explicit `_id` here — raw driver inserts (unlike
    // Mongoose's own document creation) never auto-generate one for a
    // nested array element, only for a top-level document.
    monSquatEntryId = new Types.ObjectId();
    monBenchPressEntryId = new Types.ObjectId();
    await connection.collection('planner').insertOne({
      day: 'mon',
      entries: [
        { _id: monSquatEntryId, exerciseId: squatId, sets: 5, reps: 5, weight: 100, addedAt: new Date() },
        { _id: monBenchPressEntryId, exerciseId: benchPressId, sets: 3, reps: 10, weight: null, addedAt: new Date() },
      ],
    });
  }, 30000);

  afterAll(async () => {
    await app.close();
    await mongod.stop();
    delete process.env.MONGODB_URI;
  });

  // Criterion 1 + Testing Task: all 7 days respond, in order.
  it.each(ALL_DAYS)('GET /api/planner/%s returns 200 with that day echoed back', async (day) => {
    const res = await request(app.getHttpServer()).get(`/api/planner/${day}`).expect(200);
    const body: ApiSuccess<PlannerDayData> = res.body;
    expect(body.data.day).toBe(day);
  });

  // Criterion 1 + Criterion 2: a day with a plan shows its exercise cards,
  // in the same order they were added, fully resolved (not raw ids).
  it('GET /api/planner/mon resolves each entry to its exercise name/photo, preserving order', async () => {
    const res = await request(app.getHttpServer()).get('/api/planner/mon').expect(200);
    const body: ApiSuccess<PlannerDayData> = res.body;

    expect(body.data.exercises).toHaveLength(2);

    const [first, second] = body.data.exercises;
    expect(first.id).toBe(monSquatEntryId.toString());
    expect(first.exerciseId).toBe(squatId.toString());
    expect(first.name).toBe('Squat / Max Effort');
    expect(first.imageUrl).toBe('https://example.com/squat.jpg');
    expect(first.sets).toBe(5);
    expect(first.reps).toBe(5);
    expect(first.weight).toBe(100);

    expect(second.exerciseId).toBe(benchPressId.toString());
    expect(second.name).toBe('Bench Press');
    expect(second).not.toHaveProperty('imageUrl');
    expect(second.weight).toBeNull();
  });

  // Criterion 3: a day with no plan document yet is an empty state, not a
  // broken response.
  it('GET /api/planner/tue returns an empty exercises array for a day with no plan yet (Criterion 3)', async () => {
    const res = await request(app.getHttpServer()).get('/api/planner/tue').expect(200);
    const body: ApiSuccess<PlannerDayData> = res.body;
    expect(body.data.day).toBe('tue');
    expect(body.data.exercises).toEqual([]);
  });

  it('GET /api/planner/:day rejects a value outside the 7-day taxonomy with RFC 9457 Problem Details', () => {
    return request(app.getHttpServer())
      .get('/api/planner/notaday')
      .expect(400)
      .expect('Content-Type', /application\/problem\+json/);
  });

  // Story 05-02
  describe('POST /api/planner/:day/exercises', () => {
    // Scoped to days this describe block owns exclusively — 'mon'/'tue' stay
    // untouched for the GET tests above.
    afterEach(async () => {
      await connection.collection('planner').deleteMany({ day: { $in: ['wed', 'thu', 'fri'] } });
    });

    it('appends the exercise with placeholder 3 sets / 10 reps / null weight (Criterion 4), creating the day lazily', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/planner/wed/exercises')
        .send({ exerciseId: squatId.toString() })
        .expect(201);
      const body: ApiSuccess<PlannerEntryData> = res.body;

      expect(body.data.id).toMatch(/^[0-9a-f]{24}$/);
      expect(body.data.exerciseId).toBe(squatId.toString());
      expect(body.data.name).toBe('Squat / Max Effort');
      expect(body.data.sets).toBe(3);
      expect(body.data.reps).toBe(10);
      expect(body.data.weight).toBeNull();

      const dayRes = await request(app.getHttpServer()).get('/api/planner/wed').expect(200);
      const dayBody: ApiSuccess<PlannerDayData> = dayRes.body;
      expect(dayBody.data.exercises).toHaveLength(1);
    });

    it('appends at the end of an existing day rather than replacing it (Criterion 4/9)', async () => {
      await connection.collection('planner').insertOne({
        day: 'wed',
        entries: [{ _id: new Types.ObjectId(), exerciseId: benchPressId, sets: 5, reps: 5, weight: 60, addedAt: new Date() }],
      });

      await request(app.getHttpServer())
        .post('/api/planner/wed/exercises')
        .send({ exerciseId: squatId.toString() })
        .expect(201);

      const dayRes = await request(app.getHttpServer()).get('/api/planner/wed').expect(200);
      const dayBody: ApiSuccess<PlannerDayData> = dayRes.body;
      expect(dayBody.data.exercises.map((e) => e.exerciseId)).toEqual([benchPressId.toString(), squatId.toString()]);
    });

    it('rejects a duplicate add for the same day with 409 RFC 9457 Problem Details (Criterion 3/6)', async () => {
      await request(app.getHttpServer())
        .post('/api/planner/thu/exercises')
        .send({ exerciseId: squatId.toString() })
        .expect(201);

      return request(app.getHttpServer())
        .post('/api/planner/thu/exercises')
        .send({ exerciseId: squatId.toString() })
        .expect(409)
        .expect('Content-Type', /application\/problem\+json/);
    });

    it('allows the same exercise on two different days (duplicates are only blocked per-day)', async () => {
      await request(app.getHttpServer())
        .post('/api/planner/wed/exercises')
        .send({ exerciseId: squatId.toString() })
        .expect(201);

      return request(app.getHttpServer())
        .post('/api/planner/thu/exercises')
        .send({ exerciseId: squatId.toString() })
        .expect(201);
    });

    it('returns 404 RFC 9457 Problem Details for an unknown exerciseId', () => {
      return request(app.getHttpServer())
        .post('/api/planner/fri/exercises')
        .send({ exerciseId: '000000000000000000000000' })
        .expect(404)
        .expect('Content-Type', /application\/problem\+json/);
    });

    it('returns 400 RFC 9457 Problem Details for a malformed exerciseId', () => {
      return request(app.getHttpServer())
        .post('/api/planner/fri/exercises')
        .send({ exerciseId: 'not-an-object-id' })
        .expect(400)
        .expect('Content-Type', /application\/problem\+json/);
    });

    it('rejects a day value outside the 7-day taxonomy with 400 RFC 9457 Problem Details', () => {
      return request(app.getHttpServer())
        .post('/api/planner/notaday/exercises')
        .send({ exerciseId: squatId.toString() })
        .expect(400)
        .expect('Content-Type', /application\/problem\+json/);
    });
  });

  // Story 05-03
  describe('PATCH /api/planner/:day/exercises/:entryId', () => {
    it('updates sets/reps/weight in place (Criterion 1/2), resolved with the exercise name/photo', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/api/planner/mon/exercises/${monBenchPressEntryId.toString()}`)
        .send({ sets: 4, reps: 8, weight: 62.5 })
        .expect(200);
      const body: ApiSuccess<PlannerEntryData> = res.body;

      expect(body.data.id).toBe(monBenchPressEntryId.toString());
      expect(body.data.name).toBe('Bench Press');
      expect(body.data.sets).toBe(4);
      expect(body.data.reps).toBe(8);
      expect(body.data.weight).toBe(62.5);

      // Revert so later tests relying on the 'mon' fixture aren't affected.
      await connection
        .collection('planner')
        .updateOne(
          { day: 'mon', 'entries._id': monBenchPressEntryId },
          { $set: { 'entries.$.sets': 3, 'entries.$.reps': 10, 'entries.$.weight': null } },
        );
    });

    // Criterion 3
    it("does not affect any other entry's values", async () => {
      await request(app.getHttpServer())
        .patch(`/api/planner/mon/exercises/${monSquatEntryId.toString()}`)
        .send({ sets: 6 })
        .expect(200);

      const res = await request(app.getHttpServer()).get('/api/planner/mon').expect(200);
      const body: ApiSuccess<PlannerDayData> = res.body;
      const benchPress = body.data.exercises.find((e) => e.id === monBenchPressEntryId.toString());
      expect(benchPress?.sets).toBe(3);
      expect(benchPress?.reps).toBe(10);

      // Revert.
      await connection
        .collection('planner')
        .updateOne({ day: 'mon', 'entries._id': monSquatEntryId }, { $set: { 'entries.$.sets': 5 } });
    });

    it('rejects a negative value with 400 RFC 9457 Problem Details, leaving the entry unchanged', async () => {
      await request(app.getHttpServer())
        .patch(`/api/planner/mon/exercises/${monSquatEntryId.toString()}`)
        .send({ reps: -5 })
        .expect(400)
        .expect('Content-Type', /application\/problem\+json/);

      const res = await request(app.getHttpServer()).get('/api/planner/mon').expect(200);
      const body: ApiSuccess<PlannerDayData> = res.body;
      const squat = body.data.exercises.find((e) => e.id === monSquatEntryId.toString());
      expect(squat?.reps).toBe(5);
    });

    it('returns 404 RFC 9457 Problem Details for an unknown entryId', () => {
      return request(app.getHttpServer())
        .patch(`/api/planner/mon/exercises/${new Types.ObjectId().toString()}`)
        .send({ sets: 4 })
        .expect(404)
        .expect('Content-Type', /application\/problem\+json/);
    });

    it('returns 404 RFC 9457 Problem Details for a malformed entryId', () => {
      return request(app.getHttpServer())
        .patch('/api/planner/mon/exercises/not-an-object-id')
        .send({ sets: 4 })
        .expect(404)
        .expect('Content-Type', /application\/problem\+json/);
    });

    it("returns 404 when the entry exists but under a different day", () => {
      return request(app.getHttpServer())
        .patch(`/api/planner/tue/exercises/${monSquatEntryId.toString()}`)
        .send({ sets: 4 })
        .expect(404)
        .expect('Content-Type', /application\/problem\+json/);
    });
  });

  // Story 05-04
  describe('DELETE /api/planner/:day/exercises/:entryId', () => {
    afterEach(async () => {
      await connection.collection('planner').deleteMany({ day: { $in: ['sat', 'sun'] } });
    });

    // Criterion 1/2
    it('removes the entry, preserving the remaining order (Criterion 1/2)', async () => {
      const firstId = new Types.ObjectId();
      const secondId = new Types.ObjectId();
      const thirdId = new Types.ObjectId();
      await connection.collection('planner').insertOne({
        day: 'sat',
        entries: [
          { _id: firstId, exerciseId: squatId, sets: 5, reps: 5, weight: 100, addedAt: new Date() },
          { _id: secondId, exerciseId: benchPressId, sets: 3, reps: 10, weight: null, addedAt: new Date() },
          { _id: thirdId, exerciseId: squatId, sets: 4, reps: 4, weight: 120, addedAt: new Date() },
        ],
      });

      await request(app.getHttpServer()).delete(`/api/planner/sat/exercises/${secondId.toString()}`).expect(204);

      const res = await request(app.getHttpServer()).get('/api/planner/sat').expect(200);
      const body: ApiSuccess<PlannerDayData> = res.body;
      expect(body.data.exercises.map((e) => e.id)).toEqual([firstId.toString(), thirdId.toString()]);
    });

    // Criterion 3
    it('lets the same exercise be re-added after deletion (does not stay blocked as a duplicate)', async () => {
      await request(app.getHttpServer())
        .post('/api/planner/sun/exercises')
        .send({ exerciseId: squatId.toString() })
        .expect(201);
      const dayRes = await request(app.getHttpServer()).get('/api/planner/sun').expect(200);
      const dayBody: ApiSuccess<PlannerDayData> = dayRes.body;
      const entryId = dayBody.data.exercises[0].id;

      await request(app.getHttpServer()).delete(`/api/planner/sun/exercises/${entryId}`).expect(204);

      await request(app.getHttpServer())
        .post('/api/planner/sun/exercises')
        .send({ exerciseId: squatId.toString() })
        .expect(201);
    });

    it('returns 404 RFC 9457 Problem Details for an unknown entryId', () => {
      return request(app.getHttpServer())
        .delete(`/api/planner/mon/exercises/${new Types.ObjectId().toString()}`)
        .expect(404)
        .expect('Content-Type', /application\/problem\+json/);
    });

    it('returns 404 RFC 9457 Problem Details for a malformed entryId', () => {
      return request(app.getHttpServer())
        .delete('/api/planner/mon/exercises/not-an-object-id')
        .expect(404)
        .expect('Content-Type', /application\/problem\+json/);
    });

    it('returns 404 when the entry exists but under a different day', () => {
      return request(app.getHttpServer())
        .delete(`/api/planner/tue/exercises/${monSquatEntryId.toString()}`)
        .expect(404)
        .expect('Content-Type', /application\/problem\+json/);
    });

    it('rejects a day value outside the 7-day taxonomy with 400 RFC 9457 Problem Details', () => {
      return request(app.getHttpServer())
        .delete(`/api/planner/notaday/exercises/${monSquatEntryId.toString()}`)
        .expect(400)
        .expect('Content-Type', /application\/problem\+json/);
    });
  });
});
