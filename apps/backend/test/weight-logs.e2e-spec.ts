import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/mongoose';
import { ApiSuccess } from '@shared-types';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { Connection } from 'mongoose';
import request from 'supertest';

interface WeightLogData {
  date: string;
  weightKg: number;
}

function dateNDaysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Story 11-01 — daily weight log: one entry per day, only today's can be
 * written (and rewritten), past entries are read-only, and logging keeps
 * the profile's current weight in sync.
 */
describe('Weight logs (e2e)', () => {
  let app: INestApplication;
  let mongod: MongoMemoryServer;
  let connection: Connection;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    // See health.e2e-spec.ts for why env vars must be set — and AppModule
    // imported — dynamically, before any static top-level import runs.
    process.env.NODE_ENV = 'test';
    process.env.MONGODB_URI = mongod.getUri('thryve_test');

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
    await mongod.stop();
  });

  afterEach(async () => {
    await connection.collection('weight_logs').deleteMany({});
    await connection.collection('profiles').deleteMany({});
  });

  it('GET /api/weight-logs returns an empty list before anything is logged', async () => {
    const res = await request(app.getHttpServer()).get('/api/weight-logs').expect(200);
    expect((res.body as ApiSuccess<WeightLogData[]>).data).toEqual([]);
  });

  // Criterion 2
  it("PUT /api/weight-logs/today logs today's weight", async () => {
    const res = await request(app.getHttpServer()).put('/api/weight-logs/today').send({ weightKg: 82.4 }).expect(200);
    expect((res.body as ApiSuccess<WeightLogData>).data).toEqual({ date: dateNDaysAgo(0), weightKg: 82.4 });

    const list = await request(app.getHttpServer()).get('/api/weight-logs').expect(200);
    expect((list.body as ApiSuccess<WeightLogData[]>).data).toEqual([{ date: dateNDaysAgo(0), weightKg: 82.4 }]);
  });

  // Criterion 3: editing today updates the same entry — never a second one.
  it("re-logging today updates today's entry in place", async () => {
    await request(app.getHttpServer()).put('/api/weight-logs/today').send({ weightKg: 82.4 }).expect(200);
    await request(app.getHttpServer()).put('/api/weight-logs/today').send({ weightKg: 81.9 }).expect(200);

    expect(await connection.collection('weight_logs').countDocuments({})).toBe(1);
    const list = await request(app.getHttpServer()).get('/api/weight-logs').expect(200);
    expect((list.body as ApiSuccess<WeightLogData[]>).data).toEqual([{ date: dateNDaysAgo(0), weightKg: 81.9 }]);
  });

  // Criterion 4: history newest first; logging today never touches the past.
  it("lists every entry newest first and never changes a past day's entry", async () => {
    await connection.collection('weight_logs').insertMany([
      { date: dateNDaysAgo(3), weightKg: 84 },
      { date: dateNDaysAgo(1), weightKg: 83 },
    ]);

    await request(app.getHttpServer()).put('/api/weight-logs/today').send({ weightKg: 82 }).expect(200);

    const list = await request(app.getHttpServer()).get('/api/weight-logs').expect(200);
    expect((list.body as ApiSuccess<WeightLogData[]>).data).toEqual([
      { date: dateNDaysAgo(0), weightKg: 82 },
      { date: dateNDaysAgo(1), weightKg: 83 },
      { date: dateNDaysAgo(3), weightKg: 84 },
    ]);
  });

  // Criterion 4: there's no way to address another day at all.
  it.each(['put', 'post', 'patch', 'delete'] as const)('has no %s route for a specific date', (method) => {
    return request(app.getHttpServer())[method](`/api/weight-logs/${dateNDaysAgo(1)}`).send({ weightKg: 80 }).expect(404);
  });

  // Criterion 5
  it("sets the profile's current weight to today's log", async () => {
    await request(app.getHttpServer())
      .post('/api/profile/physical-baseline')
      .send({ currentWeightKg: 90, goalWeightKg: 75, heightCm: 180, bodyFatPercent: 20 })
      .expect(200);

    await request(app.getHttpServer()).put('/api/weight-logs/today').send({ weightKg: 85.5 }).expect(200);

    const profile = await request(app.getHttpServer()).get('/api/profile').expect(200);
    expect(profile.body.data.currentWeightKg).toBe(85.5);
    expect(profile.body.data.goalWeightKg).toBe(75);
  });

  // Criterion 6
  it.each([
    ['missing', {}],
    ['zero', { weightKg: 0 }],
    ['negative', { weightKg: -70 }],
    ['implausibly high', { weightKg: 501 }],
    ['not a number', { weightKg: 'heavy' }],
  ])('rejects a %s weight with 400 RFC 9457 Problem Details', async (_label, body) => {
    await request(app.getHttpServer())
      .put('/api/weight-logs/today')
      .send(body)
      .expect(400)
      .expect('Content-Type', /application\/problem\+json/);
    expect(await connection.collection('weight_logs').countDocuments({})).toBe(0);
  });

  // Story 11-02 — the Dashboard trend asks only for its range.
  describe('GET /api/weight-logs?from=', () => {
    beforeEach(async () => {
      await connection.collection('weight_logs').insertMany([
        { date: dateNDaysAgo(40), weightKg: 88 },
        { date: dateNDaysAgo(10), weightKg: 85 },
        { date: dateNDaysAgo(6), weightKg: 84 },
        { date: dateNDaysAgo(0), weightKg: 83 },
      ]);
    });

    it('returns only entries on or after `from`, newest first', async () => {
      const res = await request(app.getHttpServer()).get('/api/weight-logs').query({ from: dateNDaysAgo(6) }).expect(200);

      expect((res.body as ApiSuccess<WeightLogData[]>).data).toEqual([
        { date: dateNDaysAgo(0), weightKg: 83 },
        { date: dateNDaysAgo(6), weightKg: 84 },
      ]);
    });

    it('still returns everything without `from`', async () => {
      const res = await request(app.getHttpServer()).get('/api/weight-logs').expect(200);
      expect((res.body as ApiSuccess<WeightLogData[]>).data).toHaveLength(4);
    });

    it.each(['yesterday', '2026-13-01', '2026-02-30', '2026-9-1'])('rejects an invalid `from` (%s) with 400 RFC 9457 Problem Details', (from) => {
      return request(app.getHttpServer())
        .get('/api/weight-logs')
        .query({ from })
        .expect(400)
        .expect('Content-Type', /application\/problem\+json/);
    });
  });
});
