import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import request from 'supertest';
import { e2eMongoUri } from './support/e2e-mongo-uri';

/**
 * Story 19-01 — habit notes and groups (`docs/spec/spec.md#19-01`): an
 * optional short note ("3.5 L", "with lunch") and a group (daily,
 * supplements, health, other; default daily). Habits stay done / not done.
 */

interface HabitData {
  id: string;
  name: string;
  note: string | null;
  group: string;
}

const habit = (extra: Record<string, unknown> = {}) => ({
  name: 'Water',
  icon: 'waterDrop',
  repeat: 'daily',
  timeOfDay: '09:00',
  ...extra,
});

describe('Habits — notes and groups (e2e)', () => {
  let app: INestApplication;
  let connection: Connection;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.MONGODB_URI = e2eMongoUri('thryve_test_habits_notes');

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
  });

  const server = () => request(app.getHttpServer());
  const create = (body: Record<string, unknown>) => server().post('/api/habits').send(body);
  const data = (res: request.Response) => (res.body as { data: HabitData }).data;

  it('creates a habit with a note and a group', async () => {
    const created = data(await create(habit({ note: ' 3.5 L ', group: 'health' })).expect(201));
    expect(created).toMatchObject({ name: 'Water', note: '3.5 L', group: 'health' });
  });

  it('defaults to group daily and no note', async () => {
    const created = data(await create(habit()).expect(201));
    expect(created).toMatchObject({ note: null, group: 'daily' });
  });

  it('reads an existing habit stored before the fields existed as daily with no note', async () => {
    await connection.collection('habits').insertOne({ ...habit(), remindersEnabled: false, remindBeforeMinutes: 10, createdAt: new Date(), updatedAt: new Date() });
    const res = await server().get('/api/habits').expect(200);
    expect((res.body as { data: HabitData[] }).data[0]).toMatchObject({ note: null, group: 'daily' });
  });

  it('edits the note and group, and an empty note clears it', async () => {
    const created = data(await create(habit({ name: 'Multivitamin', icon: 'pill', note: 'with lunch', group: 'supplements' })).expect(201));
    let updated = data(await server().patch(`/api/habits/${created.id}`).send({ note: 'with lunch, the meal with fat', group: 'supplements' }).expect(200));
    expect(updated.note).toBe('with lunch, the meal with fat');

    updated = data(await server().patch(`/api/habits/${created.id}`).send({ note: '' }).expect(200));
    expect(updated.note).toBeNull();
    expect(updated.group).toBe('supplements');
  });

  it('shows note and group in the due list', async () => {
    await create(habit({ note: '3.5 L', group: 'health' })).expect(201);
    const d = new Date();
    const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const res = await server().get(`/api/habits/due?date=${today}`).expect(200);
    expect((res.body as { data: HabitData[] }).data[0]).toMatchObject({ note: '3.5 L', group: 'health' });
  });

  it('rejects an unknown group and a note over 60 characters (400)', async () => {
    await create(habit({ group: 'meals' })).expect(400);
    await create(habit({ note: 'x'.repeat(61) })).expect(400);
  });
});
