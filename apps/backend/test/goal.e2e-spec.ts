import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import request from 'supertest';
import { e2eMongoUri } from './support/e2e-mongo-uri';

/**
 * Story 19-03 — a weight goal with a deadline and weekly checkpoints
 * (`docs/spec/spec.md#19-03`): straight-line checkpoints on the weigh-in
 * weekday (editable), status from the latest weigh-in against its week's
 * checkpoint, and waist logged with today's weight.
 */

const ADMIN_API_KEY = 'e2e-test-admin-key-goal-0123456789abcdef';

interface Goal {
  startDate: string;
  startWeightKg: number;
  targetDate: string;
  targetWeightKg: number;
  weighInDay: string;
  checkpoints: { date: string; targetKg: number }[];
  progress: {
    latestWeighIn: { date: string; weightKg: number } | null;
    checkpoint: { date: string; targetKg: number } | null;
    onTrack: boolean | null;
    behindKg: number | null;
    daysLeft: number;
  };
}

const ymd = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

describe('Goal & weekly checkpoints (e2e)', () => {
  let app: INestApplication;
  let connection: Connection;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.MONGODB_URI = e2eMongoUri('thryve_test_goal');
    process.env.ADMIN_API_KEY = ADMIN_API_KEY;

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
    delete process.env.ADMIN_API_KEY;
  });

  afterEach(async () => {
    await connection.collection('goals').deleteMany({});
    await connection.collection('weight_logs').deleteMany({});
    await connection.collection('profiles').deleteMany({});
  });

  const server = () => request(app.getHttpServer());
  const putGoal = (body: Record<string, unknown>) => server().put('/api/admin/goal').set('X-Admin-Key', ADMIN_API_KEY).send(body);
  const getGoal = async () => ((await server().get('/api/goal').expect(200)).body as { data: Goal | null }).data;

  const plan = {
    startDate: '2026-11-25',
    startWeightKg: 80,
    targetDate: '2027-02-05',
    targetWeightKg: 70,
    weighInDay: 'wed',
  };

  it('no goal yet → null', async () => {
    expect(await getGoal()).toBeNull();
  });

  it('fills weekly checkpoints in a straight line on the weigh-in day, ending on the target date', async () => {
    const goal = ((await putGoal(plan).expect(200)).body as { data: Goal }).data;
    // Wednesdays 2 Dec … 3 Feb (10), then the target date 5 Feb.
    expect(goal.checkpoints.map((c) => c.date)).toEqual([
      '2026-12-02',
      '2026-12-09',
      '2026-12-16',
      '2026-12-23',
      '2026-12-30',
      '2027-01-06',
      '2027-01-13',
      '2027-01-20',
      '2027-01-27',
      '2027-02-03',
      '2027-02-05',
    ]);
    // 72 days for 10 kg: 2 Dec is 7 days in → 80 − 10 × 7/72 = 79
    expect(goal.checkpoints[0].targetKg).toBe(79);
    expect(goal.checkpoints[goal.checkpoints.length - 1].targetKg).toBe(70);
  });

  it('keeps checkpoints given explicitly (edited in the admin)', async () => {
    const goal = ((await putGoal({ ...plan, checkpoints: [{ date: '2026-12-02', targetKg: 78.5 }, { date: '2027-02-05', targetKg: 71 }] }).expect(200)).body as { data: Goal }).data;
    expect(goal.checkpoints).toEqual([
      { date: '2026-12-02', targetKg: 78.5 },
      { date: '2027-02-05', targetKg: 71 },
    ]);
  });

  it('sets the profile goal weight', async () => {
    await putGoal(plan).expect(200);
    const profile = await connection.collection('profiles').findOne({});
    expect(profile?.goalWeightKg).toBe(70);
  });

  it('status: the latest weigh-in against its own week’s checkpoint', async () => {
    await putGoal({
      startDate: ymd(-14),
      startWeightKg: 80,
      targetDate: ymd(60),
      targetWeightKg: 70,
      weighInDay: 'wed',
      checkpoints: [
        { date: ymd(-7), targetKg: 79 },
        { date: ymd(-1), targetKg: 78 },
        { date: ymd(6), targetKg: 77 },
      ],
    }).expect(200);

    await connection.collection('weight_logs').insertMany([
      { date: ymd(-8), weightKg: 79.5 },
      { date: ymd(0), weightKg: 78.6 },
    ]);
    let goal = await getGoal();
    expect(goal?.progress).toMatchObject({
      latestWeighIn: { date: ymd(0), weightKg: 78.6 },
      checkpoint: { date: ymd(-1), targetKg: 78 },
      onTrack: false,
      behindKg: 0.6,
      daysLeft: 60,
    });

    await connection.collection('weight_logs').updateOne({ date: ymd(0) }, { $set: { weightKg: 77.9 } });
    goal = await getGoal();
    expect(goal?.progress).toMatchObject({ onTrack: true, behindKg: 0 });
  });

  it('before the first checkpoint, status compares with the start weight; with no weigh-in there is no status', async () => {
    // A weigh-in day 3 days ahead, so no checkpoint falls between the start and today.
    const ahead = new Date();
    ahead.setDate(ahead.getDate() + 3);
    const weighInDay = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][ahead.getDay()];
    await putGoal({ ...plan, startDate: ymd(-2), targetDate: ymd(70), weighInDay }).expect(200);
    let goal = await getGoal();
    expect(goal?.progress).toMatchObject({ latestWeighIn: null, onTrack: null, behindKg: null });

    await connection.collection('weight_logs').insertOne({ date: ymd(0), weightKg: 79.8 });
    goal = await getGoal();
    expect(goal?.progress).toMatchObject({ checkpoint: { date: ymd(-2), targetKg: 80 }, onTrack: true });
  });

  it('validates dates and weights', async () => {
    await putGoal({ ...plan, targetDate: '2026-11-01' }).expect(400);
    await putGoal({ ...plan, startWeightKg: 0 }).expect(400);
    await putGoal({ ...plan, weighInDay: 'funday' }).expect(400);
    await server().put('/api/admin/goal').send(plan).expect(401);
  });

  it('logs waist with today’s weight; weight alone keeps an earlier waist', async () => {
    let res = await server().put('/api/weight-logs/today').send({ weightKg: 79, waistCm: 88.5 }).expect(200);
    expect((res.body as { data: { waistCm: number } }).data.waistCm).toBe(88.5);
    res = await server().put('/api/weight-logs/today').send({ weightKg: 78.8 }).expect(200);
    expect((res.body as { data: { weightKg: number; waistCm: number } }).data).toMatchObject({ weightKg: 78.8, waistCm: 88.5 });
    await server().put('/api/weight-logs/today').send({ weightKg: 78, waistCm: 20 }).expect(400);
  });
});
