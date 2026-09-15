import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/mongoose';
import { ApiSuccess } from '@shared-types';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { Connection } from 'mongoose';
import request from 'supertest';

interface HabitData {
  id: string;
  name: string;
  icon: string;
  repeat: 'daily' | 'specificDays';
  selectedDays?: string[];
  timeOfDay: string;
  remindersEnabled: boolean;
  remindBeforeMinutes: number;
  streak: number;
}

const dailyHabit = {
  name: 'Drink Water',
  icon: 'waterDrop',
  repeat: 'daily',
  timeOfDay: '08:00',
};

const specificDaysHabit = {
  name: 'Morning Run',
  icon: 'dumbbell',
  repeat: 'specificDays',
  selectedDays: ['mon', 'wed', 'fri'],
  timeOfDay: '06:30',
};

describe('Habits (e2e)', () => {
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

    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    connection = app.get<Connection>(getConnectionToken());
    await connection.asPromise();
  });

  afterAll(async () => {
    await app.close();
    await mongod.stop();
    delete process.env.MONGODB_URI;
  });

  afterEach(async () => {
    await connection.collection('habits').deleteMany({});
  });

  it('POST /api/habits creates a Daily habit with no selectedDays in the response', () => {
    return request(app.getHttpServer())
      .post('/api/habits')
      .send(dailyHabit)
      .expect(201)
      .expect((res) => {
        const body: ApiSuccess<HabitData> = res.body;
        expect(body.data.id).toBeDefined();
        expect(body.data.name).toBe(dailyHabit.name);
        expect(body.data.icon).toBe(dailyHabit.icon);
        expect(body.data.repeat).toBe('daily');
        expect(body.data.timeOfDay).toBe(dailyHabit.timeOfDay);
        expect(body.data.remindersEnabled).toBe(false);
        expect(body.data.remindBeforeMinutes).toBe(10);
        expect(body.data.streak).toBe(0);
        expect(body.data).not.toHaveProperty('selectedDays');
      });
  });

  it('POST /api/habits creates a Specific Days habit with its selected days', () => {
    return request(app.getHttpServer())
      .post('/api/habits')
      .send(specificDaysHabit)
      .expect(201)
      .expect((res) => {
        const body: ApiSuccess<HabitData> = res.body;
        expect(body.data.repeat).toBe('specificDays');
        expect(body.data.selectedDays).toEqual(['mon', 'wed', 'fri']);
      });
  });

  it('POST /api/habits accepts explicit remindersEnabled/remindBeforeMinutes', () => {
    return request(app.getHttpServer())
      .post('/api/habits')
      .send({ ...dailyHabit, remindersEnabled: true, remindBeforeMinutes: 30 })
      .expect(201)
      .expect((res) => {
        const body: ApiSuccess<HabitData> = res.body;
        expect(body.data.remindersEnabled).toBe(true);
        expect(body.data.remindBeforeMinutes).toBe(30);
      });
  });

  it('POST /api/habits ignores a stray selectedDays sent alongside repeat=daily — never persisted or echoed back', () => {
    return request(app.getHttpServer())
      .post('/api/habits')
      .send({ ...dailyHabit, selectedDays: ['mon'] })
      .expect(201)
      .expect((res) => {
        const body: ApiSuccess<HabitData> = res.body;
        expect(body.data).not.toHaveProperty('selectedDays');
      });
  });

  it('POST /api/habits rejects Specific Days with zero selected days (RFC 9457)', () => {
    return request(app.getHttpServer())
      .post('/api/habits')
      .send({ ...specificDaysHabit, selectedDays: [] })
      .expect(400)
      .expect('Content-Type', /application\/problem\+json/);
  });

  it('POST /api/habits rejects Specific Days with selectedDays entirely missing (RFC 9457)', () => {
    const { selectedDays, ...withoutDays } = specificDaysHabit;
    void selectedDays;
    return request(app.getHttpServer())
      .post('/api/habits')
      .send(withoutDays)
      .expect(400)
      .expect('Content-Type', /application\/problem\+json/);
  });

  it('POST /api/habits rejects an invalid day value in selectedDays (RFC 9457)', () => {
    return request(app.getHttpServer())
      .post('/api/habits')
      .send({ ...specificDaysHabit, selectedDays: ['funday'] })
      .expect(400)
      .expect('Content-Type', /application\/problem\+json/);
  });

  it('POST /api/habits rejects an invalid icon (RFC 9457)', () => {
    return request(app.getHttpServer())
      .post('/api/habits')
      .send({ ...dailyHabit, icon: 'not-a-real-icon' })
      .expect(400)
      .expect('Content-Type', /application\/problem\+json/);
  });

  it('POST /api/habits rejects an invalid repeat value (RFC 9457)', () => {
    return request(app.getHttpServer())
      .post('/api/habits')
      .send({ ...dailyHabit, repeat: 'weekly' })
      .expect(400)
      .expect('Content-Type', /application\/problem\+json/);
  });

  it('POST /api/habits rejects a missing name (RFC 9457)', () => {
    const { name, ...withoutName } = dailyHabit;
    void name;
    return request(app.getHttpServer())
      .post('/api/habits')
      .send(withoutName)
      .expect(400)
      .expect('Content-Type', /application\/problem\+json/);
  });

  it('POST /api/habits rejects a malformed timeOfDay (RFC 9457)', () => {
    return request(app.getHttpServer())
      .post('/api/habits')
      .send({ ...dailyHabit, timeOfDay: '8am' })
      .expect(400)
      .expect('Content-Type', /application\/problem\+json/);
  });

  it('POST /api/habits rejects an out-of-range remindBeforeMinutes (RFC 9457)', () => {
    return request(app.getHttpServer())
      .post('/api/habits')
      .send({ ...dailyHabit, remindBeforeMinutes: 7 })
      .expect(400)
      .expect('Content-Type', /application\/problem\+json/);
  });

  // Story 03-04's Backend Task, pulled forward — a habit tracker that
  // doesn't survive an app relaunch isn't useful, so this landed alongside
  // 03-01 rather than waiting.
  it('GET /api/habits returns an empty array when no habits exist', () => {
    return request(app.getHttpServer())
      .get('/api/habits')
      .expect(200)
      .expect((res) => {
        const body: ApiSuccess<HabitData[]> = res.body;
        expect(body.data).toEqual([]);
      });
  });

  it('GET /api/habits returns every created habit, each with a stubbed streak of 0', async () => {
    await request(app.getHttpServer()).post('/api/habits').send(dailyHabit).expect(201);
    await request(app.getHttpServer()).post('/api/habits').send(specificDaysHabit).expect(201);

    return request(app.getHttpServer())
      .get('/api/habits')
      .expect(200)
      .expect((res) => {
        const body: ApiSuccess<HabitData[]> = res.body;
        expect(body.data).toHaveLength(2);
        const names = body.data.map((habit) => habit.name);
        expect(names).toContain(dailyHabit.name);
        expect(names).toContain(specificDaysHabit.name);
        for (const habit of body.data) {
          expect(habit.streak).toBe(0);
        }
      });
  });

  // Story 03-02
  it('GET /api/habits/:id returns the single habit by its id', async () => {
    const created = await request(app.getHttpServer()).post('/api/habits').send(dailyHabit).expect(201);
    const id = (created.body as ApiSuccess<HabitData>).data.id;

    return request(app.getHttpServer())
      .get(`/api/habits/${id}`)
      .expect(200)
      .expect((res) => {
        const body: ApiSuccess<HabitData> = res.body;
        expect(body.data.id).toBe(id);
        expect(body.data.name).toBe(dailyHabit.name);
      });
  });

  it('GET /api/habits/:id returns 404 RFC 9457 Problem Details for a well-formed but unknown id', () => {
    return request(app.getHttpServer())
      .get('/api/habits/000000000000000000000000')
      .expect(404)
      .expect('Content-Type', /application\/problem\+json/);
  });

  it('GET /api/habits/:id returns 404 (not 500) RFC 9457 Problem Details for a malformed id', () => {
    return request(app.getHttpServer())
      .get('/api/habits/not-a-valid-object-id')
      .expect(404)
      .expect('Content-Type', /application\/problem\+json/);
  });

  it('PATCH /api/habits/:id updates only the fields sent, leaving the rest untouched', async () => {
    const created = await request(app.getHttpServer()).post('/api/habits').send(dailyHabit).expect(201);
    const id = (created.body as ApiSuccess<HabitData>).data.id;

    return request(app.getHttpServer())
      .patch(`/api/habits/${id}`)
      .send({ name: 'Drink More Water' })
      .expect(200)
      .expect((res) => {
        const body: ApiSuccess<HabitData> = res.body;
        expect(body.data.name).toBe('Drink More Water');
        expect(body.data.icon).toBe(dailyHabit.icon);
        expect(body.data.repeat).toBe('daily');
        expect(body.data.timeOfDay).toBe(dailyHabit.timeOfDay);
      });
  });

  it('PATCH /api/habits/:id switches Daily to Specific Days and stores the selected days', async () => {
    const created = await request(app.getHttpServer()).post('/api/habits').send(dailyHabit).expect(201);
    const id = (created.body as ApiSuccess<HabitData>).data.id;

    return request(app.getHttpServer())
      .patch(`/api/habits/${id}`)
      .send({ repeat: 'specificDays', selectedDays: ['tue', 'thu'] })
      .expect(200)
      .expect((res) => {
        const body: ApiSuccess<HabitData> = res.body;
        expect(body.data.repeat).toBe('specificDays');
        expect(body.data.selectedDays).toEqual(['tue', 'thu']);
      });
  });

  it('PATCH /api/habits/:id switching Specific Days back to Daily actually clears selectedDays (not just ignores it)', async () => {
    const created = await request(app.getHttpServer()).post('/api/habits').send(specificDaysHabit).expect(201);
    const id = (created.body as ApiSuccess<HabitData>).data.id;

    return request(app.getHttpServer())
      .patch(`/api/habits/${id}`)
      .send({ repeat: 'daily' })
      .expect(200)
      .expect((res) => {
        const body: ApiSuccess<HabitData> = res.body;
        expect(body.data.repeat).toBe('daily');
        expect(body.data).not.toHaveProperty('selectedDays');
      });
  });

  it('PATCH /api/habits/:id rejects switching to Specific Days with zero selected days (RFC 9457)', async () => {
    const created = await request(app.getHttpServer()).post('/api/habits').send(dailyHabit).expect(201);
    const id = (created.body as ApiSuccess<HabitData>).data.id;

    return request(app.getHttpServer())
      .patch(`/api/habits/${id}`)
      .send({ repeat: 'specificDays', selectedDays: [] })
      .expect(400)
      .expect('Content-Type', /application\/problem\+json/);
  });

  it('PATCH /api/habits/:id returns 404 RFC 9457 Problem Details for an unknown id', () => {
    return request(app.getHttpServer())
      .patch('/api/habits/000000000000000000000000')
      .send({ name: 'Anything' })
      .expect(404)
      .expect('Content-Type', /application\/problem\+json/);
  });

  it('PATCH /api/habits/:id returns 404 (not 500) RFC 9457 Problem Details for a malformed id', () => {
    return request(app.getHttpServer())
      .patch('/api/habits/not-a-valid-object-id')
      .send({ name: 'Anything' })
      .expect(404)
      .expect('Content-Type', /application\/problem\+json/);
  });

  // Story 03-03
  it('DELETE /api/habits/:id removes the habit — 204 No Content, gone from GET /habits after', async () => {
    const created = await request(app.getHttpServer()).post('/api/habits').send(dailyHabit).expect(201);
    const id = (created.body as ApiSuccess<HabitData>).data.id;

    await request(app.getHttpServer()).delete(`/api/habits/${id}`).expect(204).expect((res) => {
      expect(res.body).toEqual({});
    });

    const list = await request(app.getHttpServer()).get('/api/habits').expect(200);
    const ids = (list.body as ApiSuccess<HabitData[]>).data.map((habit) => habit.id);
    expect(ids).not.toContain(id);
  });

  it('DELETE /api/habits/:id returns 404 RFC 9457 Problem Details for an unknown id', () => {
    return request(app.getHttpServer())
      .delete('/api/habits/000000000000000000000000')
      .expect(404)
      .expect('Content-Type', /application\/problem\+json/);
  });

  it('DELETE /api/habits/:id returns 404 (not 500) RFC 9457 Problem Details for a malformed id', () => {
    return request(app.getHttpServer())
      .delete('/api/habits/not-a-valid-object-id')
      .expect(404)
      .expect('Content-Type', /application\/problem\+json/);
  });

  it('DELETE /api/habits/:id does not affect other habits', async () => {
    const first = await request(app.getHttpServer()).post('/api/habits').send(dailyHabit).expect(201);
    const second = await request(app.getHttpServer()).post('/api/habits').send(specificDaysHabit).expect(201);
    const firstId = (first.body as ApiSuccess<HabitData>).data.id;
    const secondId = (second.body as ApiSuccess<HabitData>).data.id;

    await request(app.getHttpServer()).delete(`/api/habits/${firstId}`).expect(204);

    const list = await request(app.getHttpServer()).get('/api/habits').expect(200);
    const ids = (list.body as ApiSuccess<HabitData[]>).data.map((habit) => habit.id);
    expect(ids).toEqual([secondId]);
  });

  // Story 04-01 — 2026-09-14 is a Monday, 2026-09-16 a Wednesday,
  // 2026-09-20 a Sunday (verified independently, not just asserted here).
  it('GET /api/habits/due?date= returns Daily habits and Specific Days habits due that weekday', async () => {
    await request(app.getHttpServer()).post('/api/habits').send(dailyHabit).expect(201);
    await request(app.getHttpServer()).post('/api/habits').send(specificDaysHabit).expect(201); // mon/wed/fri
    await request(app.getHttpServer())
      .post('/api/habits')
      .send({ name: 'Team Standup', icon: 'flame', repeat: 'specificDays', selectedDays: ['tue', 'thu'], timeOfDay: '09:00' })
      .expect(201);

    return request(app.getHttpServer())
      .get('/api/habits/due')
      .query({ date: '2026-09-14' }) // Monday
      .expect(200)
      .expect((res) => {
        const body: ApiSuccess<HabitData[]> = res.body;
        const names = body.data.map((habit) => habit.name);
        expect(names).toContain(dailyHabit.name);
        expect(names).toContain(specificDaysHabit.name);
        expect(names).not.toContain('Team Standup');
      });
  });

  it('GET /api/habits/due?date= excludes a Specific Days habit on a day it is not scheduled', async () => {
    await request(app.getHttpServer()).post('/api/habits').send(dailyHabit).expect(201);
    await request(app.getHttpServer()).post('/api/habits').send(specificDaysHabit).expect(201); // mon/wed/fri

    return request(app.getHttpServer())
      .get('/api/habits/due')
      .query({ date: '2026-09-20' }) // Sunday — not in mon/wed/fri
      .expect(200)
      .expect((res) => {
        const body: ApiSuccess<HabitData[]> = res.body;
        expect(body.data).toHaveLength(1);
        expect(body.data[0].name).toBe(dailyHabit.name);
      });
  });

  it('GET /api/habits/due?date= returns an empty array when nothing is due that day', async () => {
    await request(app.getHttpServer())
      .post('/api/habits')
      .send({ name: 'Team Standup', icon: 'flame', repeat: 'specificDays', selectedDays: ['tue', 'thu'], timeOfDay: '09:00' })
      .expect(201);

    return request(app.getHttpServer())
      .get('/api/habits/due')
      .query({ date: '2026-09-14' }) // Monday — not tue/thu
      .expect(200)
      .expect((res) => {
        const body: ApiSuccess<HabitData[]> = res.body;
        expect(body.data).toEqual([]);
      });
  });

  it('GET /api/habits/due rejects a missing date (RFC 9457)', () => {
    return request(app.getHttpServer()).get('/api/habits/due').expect(400).expect('Content-Type', /application\/problem\+json/);
  });

  it('GET /api/habits/due rejects a malformed date format (RFC 9457)', () => {
    return request(app.getHttpServer())
      .get('/api/habits/due')
      .query({ date: '09/14/2026' })
      .expect(400)
      .expect('Content-Type', /application\/problem\+json/);
  });

  it('GET /api/habits/due rejects a well-formed but nonexistent calendar date (RFC 9457)', () => {
    return request(app.getHttpServer())
      .get('/api/habits/due')
      .query({ date: '2026-02-30' })
      .expect(400)
      .expect('Content-Type', /application\/problem\+json/);
  });
});
