import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/mongoose';
import { Connection, Types } from 'mongoose';
import request from 'supertest';
import { e2eMongoUri } from './support/e2e-mongo-uri';

/**
 * Story 19-04 — timed cardio entries in weekly and dated plans
 * (`docs/spec/spec.md#19-04`): minutes, speed, incline, zone note and
 * intervals; `kind: 'timed'` with a readable summary; old entries read as
 * `sets`; clone, make recurring and move keep the cardio fields.
 */

interface Entry {
  id: string;
  exerciseId: string;
  kind: 'sets' | 'timed';
  sets: number;
  reps: number;
  cardio?: Record<string, unknown>;
  summary?: string;
}

const ymd = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const JS_DAY = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const weekdayIn = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return JS_DAY[d.getDay()];
};

const treadmill = new Types.ObjectId();
const bike = new Types.ObjectId();
const squat = new Types.ObjectId();
const ex = (id: Types.ObjectId, name: string) => ({ _id: id, name, equipments: [], bodyParts: ['Cardio'], exerciseType: 'Cardio', sortPriority: 1, relatedExercises: [], deletedAt: null });

const zone2 = { minutes: 40, speedKmh: 5.5, inclinePct: 6, zone: 'Zone 2, 115–130 bpm' };
const intervals = { minutes: 25, zone: 'Intervals', intervals: { rounds: 6, workMinutes: 1, workNote: '10–12% incline', restMinutes: 2, restNote: 'easy' } };

describe('Planner — cardio entries (e2e)', () => {
  let app: INestApplication;
  let connection: Connection;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.MONGODB_URI = e2eMongoUri('thryve_test_planner_cardio');

    const { AppModule } = await import('../src/app.module');
    const { configureApp } = await import('../src/core/bootstrap');

    const moduleFixture = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    connection = app.get<Connection>(getConnectionToken());
    await connection.asPromise();
    await connection.collection('exercises').insertMany([ex(treadmill, 'Incline Treadmill Walk'), ex(bike, 'Stationary Bike'), ex(squat, 'Goblet Squat')]);
  }, 30000);

  afterAll(async () => {
    await app.close();
    delete process.env.MONGODB_URI;
  });

  afterEach(async () => {
    await connection.collection('planner').deleteMany({});
    await connection.collection('dated_plans').deleteMany({});
  });

  const server = () => request(app.getHttpServer());
  const datePlan = async (date: string) => ((await server().get(`/api/planner/dates/${date}`).expect(200)).body as { data: { exercises: Entry[] } }).data.exercises;

  it('a dated plan takes timed entries and reads them back with a summary', async () => {
    await server()
      .put(`/api/planner/dates/${ymd(1)}`)
      .send({
        exercises: [
          { exerciseId: squat.toString(), sets: 3, reps: 10 },
          { exerciseId: treadmill.toString(), sets: 1, reps: 40, cardio: zone2 },
          { exerciseId: bike.toString(), sets: 1, reps: 25, cardio: intervals },
        ],
      })
      .expect(200);
    const entries = await datePlan(ymd(1));
    expect(entries.map((e) => e.kind)).toEqual(['sets', 'timed', 'timed']);
    expect(entries[0].cardio).toBeUndefined();
    expect(entries[1].cardio).toEqual(zone2);
    expect(entries[1].summary).toBe('40 min · 5.5 km/h · 6% incline · Zone 2, 115–130 bpm');
    expect(entries[2].summary).toBe('6 × (1 min 10–12% incline / 2 min easy) · 25 min · Intervals');
  });

  it('a timed entry’s sets/reps default to 1 × minutes', async () => {
    await server()
      .put(`/api/planner/dates/${ymd(1)}`)
      .send({ exercises: [{ exerciseId: treadmill.toString(), sets: 1, reps: 1, cardio: { minutes: 30 } }] })
      .expect(200);
    const [entry] = await datePlan(ymd(1));
    expect(entry).toMatchObject({ kind: 'timed', sets: 1, reps: 30, summary: '30 min' });
  });

  it('edits a weekly entry into a timed one and back (PATCH)', async () => {
    const added = await server().post(`/api/planner/${weekdayIn(2)}/exercises`).send({ exerciseId: treadmill.toString() }).expect(201);
    const id = (added.body as { data: Entry }).data.id;
    let res = await server().patch(`/api/planner/${weekdayIn(2)}/exercises/${id}`).send({ cardio: zone2 }).expect(200);
    expect((res.body as { data: Entry }).data).toMatchObject({ kind: 'timed', reps: 40, cardio: zone2 });

    res = await server().patch(`/api/planner/${weekdayIn(2)}/exercises/${id}`).send({ cardio: null, sets: 3, reps: 12 }).expect(200);
    expect((res.body as { data: Entry }).data).toMatchObject({ kind: 'sets', sets: 3, reps: 12 });
    expect((res.body as { data: Entry }).data.cardio).toBeUndefined();
  });

  it('an entry stored before 19-04 reads as sets', async () => {
    await connection.collection('planner').insertOne({ day: weekdayIn(3), entries: [{ _id: new Types.ObjectId(), exerciseId: squat, sets: 4, reps: 8, weight: 20, addedAt: new Date() }] });
    const res = await server().get(`/api/planner/${weekdayIn(3)}`).expect(200);
    expect((res.body as { data: { exercises: Entry[] } }).data.exercises[0]).toMatchObject({ kind: 'sets', sets: 4, reps: 8 });
  });

  it('make recurring, clone and move keep the cardio fields', async () => {
    await server()
      .put(`/api/planner/dates/${ymd(1)}`)
      .send({ exercises: [{ exerciseId: treadmill.toString(), sets: 1, reps: 40, cardio: zone2 }] })
      .expect(200);

    await server().post(`/api/planner/dates/${ymd(1)}/make-recurring`).send({ day: 'mon', mode: 'replace' }).expect(200);
    let res = await server().get('/api/planner/mon').expect(200);
    expect((res.body as { data: { exercises: Entry[] } }).data.exercises[0].cardio).toEqual(zone2);

    await server().post('/api/planner/fri/clone-from/mon').expect(200);
    res = await server().get('/api/planner/fri').expect(200);
    expect((res.body as { data: { exercises: Entry[] } }).data.exercises[0].cardio).toEqual(zone2);

    await server().post(`/api/planner/dates/${ymd(1)}/move`).send({ to: ymd(5) }).expect(200);
    expect((await datePlan(ymd(5)))[0].cardio).toEqual(zone2);
  });

  it('validates cardio fields', async () => {
    const put = (cardio: unknown) =>
      server().put(`/api/planner/dates/${ymd(1)}`).send({ exercises: [{ exerciseId: treadmill.toString(), sets: 1, reps: 1, cardio }] });
    await put({ minutes: 0 }).expect(400);
    await put({ minutes: 30, inclinePct: 40 }).expect(400);
    await put({ minutes: 30, intervals: { rounds: 0, workMinutes: 1, restMinutes: 1 } }).expect(400);
  });
});
