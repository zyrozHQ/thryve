import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/mongoose';
import { ApiSuccess } from '@shared-types';
import { e2eMongoUri } from './support/e2e-mongo-uri';
import { Connection, Types } from 'mongoose';
import request from 'supertest';
import type { HabitSweepService } from '../src/modules/habits/habit-sweep.service';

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
  isDone?: boolean;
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

// Local-time "YYYY-MM-DD" — matches `todayDateString()`'s own logic
// (both this test file and the server run in the same process/time zone).
function dateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function todayString(): string {
  return dateString(new Date());
}

function yesterdayString(): string {
  return dateOffsetString(1);
}

function dateOffsetString(daysAgo: number): string {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return dateString(date);
}

describe('Habits (e2e)', () => {
  let app: INestApplication;
  let connection: Connection;
  let sweepService: HabitSweepService;

  beforeAll(async () => {
    // See health.e2e-spec.ts for why env vars must be set — and AppModule
    // imported — dynamically, before any static top-level import runs.
    process.env.NODE_ENV = 'test';
    process.env.MONGODB_URI = e2eMongoUri('thryve_test_habits');

    const { AppModule } = await import('../src/app.module');
    const { configureApp } = await import('../src/core/bootstrap');
    const habitSweepModule = await import('../src/modules/habits/habit-sweep.service');

    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    sweepService = app.get(habitSweepModule.HabitSweepService);

    connection = app.get<Connection>(getConnectionToken());
    await connection.asPromise();
  });

  afterAll(async () => {
    await app.close();
    delete process.env.MONGODB_URI;
  });

  afterEach(async () => {
    await connection.collection('habits').deleteMany({});
    await connection.collection('habit_completions').deleteMany({});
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

  it('GET /api/habits/due?date= reflects real completion state for that date (Story 04-02)', async () => {
    const first = await request(app.getHttpServer()).post('/api/habits').send(dailyHabit).expect(201);
    const second = await request(app.getHttpServer())
      .post('/api/habits')
      .send({ name: 'Read', icon: 'book', repeat: 'daily', timeOfDay: '21:00' })
      .expect(201);
    const firstId = (first.body as ApiSuccess<HabitData>).data.id;
    const secondId = (second.body as ApiSuccess<HabitData>).data.id;
    const today = todayString();
    await request(app.getHttpServer()).post(`/api/habits/${firstId}/completions/${today}`).expect(201);

    return request(app.getHttpServer())
      .get('/api/habits/due')
      .query({ date: today })
      .expect(200)
      .expect((res) => {
        const body: ApiSuccess<HabitData[]> = res.body;
        const first = body.data.find((habit) => habit.id === firstId);
        const second = body.data.find((habit) => habit.id === secondId);
        expect(first?.isDone).toBe(true);
        expect(second?.isDone).toBe(false);
      });
  });

  it('GET /api/habits (not /due) never surfaces isDone — that concept only applies to a specific date', async () => {
    await request(app.getHttpServer()).post('/api/habits').send(dailyHabit).expect(201);

    return request(app.getHttpServer())
      .get('/api/habits')
      .expect(200)
      .expect((res) => {
        const body: ApiSuccess<HabitData[]> = res.body;
        expect(body.data[0]).not.toHaveProperty('isDone');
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

  // Story 04-02
  describe('completions', () => {
    async function createHabitId(): Promise<string> {
      const created = await request(app.getHttpServer()).post('/api/habits').send(dailyHabit).expect(201);
      return (created.body as ApiSuccess<HabitData>).data.id;
    }

    it('Criterion 3: no completion entry exists for a due-but-never-toggled habit', async () => {
      const habitId = await createHabitId();

      const count = await connection.collection('habit_completions').countDocuments({});
      expect(count).toBe(0);
      void habitId;
    });

    it('Criterion 1: POST marks a habit done for today', async () => {
      const habitId = await createHabitId();
      const today = todayString();

      await request(app.getHttpServer()).post(`/api/habits/${habitId}/completions/${today}`).expect(201);

      const entry = await connection.collection('habit_completions').findOne({ date: today });
      expect(entry).not.toBeNull();
      expect(entry?.status).toBe('done');
      expect(entry?.habitId.toString()).toBe(habitId);
    });

    it('Criterion 2: DELETE un-marks it — no entry remains', async () => {
      const habitId = await createHabitId();
      const today = todayString();
      await request(app.getHttpServer()).post(`/api/habits/${habitId}/completions/${today}`).expect(201);

      await request(app.getHttpServer()).delete(`/api/habits/${habitId}/completions/${today}`).expect(204);

      const entry = await connection.collection('habit_completions').findOne({ date: today });
      expect(entry).toBeNull();
    });

    it('re-marking done twice is idempotent-safe — exactly one entry, no duplicate-key error', async () => {
      const habitId = await createHabitId();
      const today = todayString();

      await request(app.getHttpServer()).post(`/api/habits/${habitId}/completions/${today}`).expect(201);
      await request(app.getHttpServer()).post(`/api/habits/${habitId}/completions/${today}`).expect(201);

      const count = await connection.collection('habit_completions').countDocuments({ date: today });
      expect(count).toBe(1);
    });

    it('un-marking when nothing was ever marked is a safe no-op', async () => {
      const habitId = await createHabitId();
      const today = todayString();

      await request(app.getHttpServer()).delete(`/api/habits/${habitId}/completions/${today}`).expect(204);
    });

    it('Criterion 4: POST rejects a past date (RFC 9457)', async () => {
      const habitId = await createHabitId();

      return request(app.getHttpServer())
        .post(`/api/habits/${habitId}/completions/${yesterdayString()}`)
        .expect(400)
        .expect('Content-Type', /application\/problem\+json/);
    });

    it('Criterion 4: DELETE rejects a past date (RFC 9457)', async () => {
      const habitId = await createHabitId();

      return request(app.getHttpServer())
        .delete(`/api/habits/${habitId}/completions/${yesterdayString()}`)
        .expect(400)
        .expect('Content-Type', /application\/problem\+json/);
    });

    it('POST returns 404 RFC 9457 Problem Details for an unknown habit id', () => {
      return request(app.getHttpServer())
        .post(`/api/habits/000000000000000000000000/completions/${todayString()}`)
        .expect(404)
        .expect('Content-Type', /application\/problem\+json/);
    });

    it('POST returns 404 (not 500) RFC 9457 Problem Details for a malformed habit id', () => {
      return request(app.getHttpServer())
        .post(`/api/habits/not-a-valid-object-id/completions/${todayString()}`)
        .expect(404)
        .expect('Content-Type', /application\/problem\+json/);
    });

    // Closes Story 03-03's originally-deferred gap: this collection didn't
    // exist when that story shipped, so cascade-delete had nothing to
    // cascade to. It does now.
    it('deleting a habit also deletes its completion entries', async () => {
      const habitId = await createHabitId();
      const today = todayString();
      await request(app.getHttpServer()).post(`/api/habits/${habitId}/completions/${today}`).expect(201);

      await request(app.getHttpServer()).delete(`/api/habits/${habitId}`).expect(204);

      const count = await connection.collection('habit_completions').countDocuments({});
      expect(count).toBe(0);
    });

    // Closes Story 03-02's originally-deferred Criterion 4: that story
    // shipped before this collection existed, so there was nothing to
    // assert against. There is now — seed a past-dated entry directly
    // (the API itself can only ever write today's date) and confirm
    // editing the habit's schedule doesn't touch it.
    it("editing a habit's schedule never alters its past completion entries (Story 03-02, Criterion 4)", async () => {
      const habitId = await createHabitId();
      const pastDate = yesterdayString();
      await connection.collection('habit_completions').insertOne({
        habitId: Types.ObjectId.createFromHexString(habitId),
        date: pastDate,
        status: 'done',
      });

      await request(app.getHttpServer())
        .patch(`/api/habits/${habitId}`)
        .send({ repeat: 'specificDays', selectedDays: ['mon'] })
        .expect(200);

      const entry = await connection.collection('habit_completions').findOne({ date: pastDate });
      expect(entry).not.toBeNull();
      expect(entry?.status).toBe('done');
    });
  });

  // Story 04-03
  describe('streaks', () => {
    /**
     * A habit created "just now" via the API has a `createdAt` of today —
     * `computeStreak` deliberately never looks earlier than that (no
     * fabricated pre-history), so any test seeding *past* completion
     * dates has to backdate the habit's own `createdAt` first, or those
     * seeded dates fall outside the real streak window and get silently
     * ignored. Real habits never need this — their `createdAt` is always
     * genuinely in the past by the time they have history.
     */
    async function backdateHabitCreatedAt(habitId: string, daysAgo: number): Promise<void> {
      const createdAt = new Date();
      createdAt.setDate(createdAt.getDate() - daysAgo);
      await connection.collection('habits').updateOne({ _id: Types.ObjectId.createFromHexString(habitId) }, { $set: { createdAt } });
    }

    it('Criterion 5: a Daily habit streak increments as soon as today is marked done', async () => {
      const created = await request(app.getHttpServer()).post('/api/habits').send(dailyHabit).expect(201);
      const habitId = (created.body as ApiSuccess<HabitData>).data.id;

      await request(app.getHttpServer()).post(`/api/habits/${habitId}/completions/${todayString()}`).expect(201);

      const response = await request(app.getHttpServer()).get(`/api/habits/${habitId}`).expect(200);
      expect((response.body as ApiSuccess<HabitData>).data.streak).toBe(1);
    });

    it('a Daily habit streak counts real consecutive past done days', async () => {
      const created = await request(app.getHttpServer()).post('/api/habits').send(dailyHabit).expect(201);
      const habitId = (created.body as ApiSuccess<HabitData>).data.id;
      await backdateHabitCreatedAt(habitId, 30);
      const objectId = Types.ObjectId.createFromHexString(habitId);
      await connection.collection('habit_completions').insertMany([
        { habitId: objectId, date: dateOffsetString(1), status: 'done' },
        { habitId: objectId, date: dateOffsetString(2), status: 'done' },
        { habitId: objectId, date: dateOffsetString(3), status: 'done' },
      ]);

      const response = await request(app.getHttpServer()).get(`/api/habits/${habitId}`).expect(200);
      expect((response.body as ApiSuccess<HabitData>).data.streak).toBe(3);
    });

    it('Criterion 2: a missed entry in the past correctly caps the streak, without rewriting anything', async () => {
      const created = await request(app.getHttpServer()).post('/api/habits').send(dailyHabit).expect(201);
      const habitId = (created.body as ApiSuccess<HabitData>).data.id;
      await backdateHabitCreatedAt(habitId, 30);
      const objectId = Types.ObjectId.createFromHexString(habitId);
      await connection.collection('habit_completions').insertMany([
        { habitId: objectId, date: dateOffsetString(1), status: 'done' },
        { habitId: objectId, date: dateOffsetString(2), status: 'missed' },
        { habitId: objectId, date: dateOffsetString(3), status: 'done' },
      ]);

      const response = await request(app.getHttpServer()).get(`/api/habits/${habitId}`).expect(200);
      expect((response.body as ApiSuccess<HabitData>).data.streak).toBe(1);
    });

    it('Criteria 3-4: a Specific Days habit displays the minimum of its independent per-day streaks', async () => {
      const created = await request(app.getHttpServer()).post('/api/habits').send(specificDaysHabit).expect(201); // mon/wed/fri
      const habitId = (created.body as ApiSuccess<HabitData>).data.id;
      await backdateHabitCreatedAt(habitId, 60);
      const objectId = Types.ObjectId.createFromHexString(habitId);

      // Find the most recent Monday, Wednesday, and Friday strictly before
      // today — today is still in progress, so a "missed" dated today
      // doesn't break a streak yet (this test failed on Wednesdays).
      const mostRecent = (targetDay: number): Date => {
        const date = new Date();
        date.setDate(date.getDate() - 1);
        while (date.getDay() !== targetDay) date.setDate(date.getDate() - 1);
        return date;
      };
      const lastMonday = mostRecent(1);
      const lastWednesday = mostRecent(3);
      const priorWednesday = new Date(lastWednesday);
      priorWednesday.setDate(priorWednesday.getDate() - 7);
      const lastFriday = mostRecent(5);
      const priorFriday = new Date(lastFriday);
      priorFriday.setDate(priorFriday.getDate() - 7);

      await connection.collection('habit_completions').insertMany([
        { habitId: objectId, date: dateString(lastMonday), status: 'done' },
        { habitId: objectId, date: dateString(lastWednesday), status: 'missed' }, // breaks Wednesday's streak
        { habitId: objectId, date: dateString(priorWednesday), status: 'done' },
        { habitId: objectId, date: dateString(lastFriday), status: 'done' },
        { habitId: objectId, date: dateString(priorFriday), status: 'done' },
      ]);

      const response = await request(app.getHttpServer()).get(`/api/habits/${habitId}`).expect(200);
      // Monday streak ≥1, Friday streak = 2, Wednesday streak = 0 (missed) → minimum = 0.
      expect((response.body as ApiSuccess<HabitData>).data.streak).toBe(0);
    });

    it('a freshly created habit with no completions has a streak of 0', async () => {
      const created = await request(app.getHttpServer()).post('/api/habits').send(dailyHabit).expect(201);
      expect((created.body as ApiSuccess<HabitData>).data.streak).toBe(0);
    });
  });

  // Story 04-03
  describe('end-of-day sweep', () => {
    function tomorrow(): Date {
      const date = new Date();
      date.setDate(date.getDate() + 1);
      return date;
    }

    it('Criterion 1: writes a missed entry for a due habit with no completion', async () => {
      const created = await request(app.getHttpServer()).post('/api/habits').send(dailyHabit).expect(201);
      const habitId = (created.body as ApiSuccess<HabitData>).data.id;

      // Sweeping "tomorrow" finalizes today, per `HabitSweepService.runSweep`'s
      // own "day that ended" = referenceDate - 1 day.
      await sweepService.runSweep(tomorrow());

      const entry = await connection.collection('habit_completions').findOne({
        habitId: Types.ObjectId.createFromHexString(habitId),
        date: todayString(),
      });
      expect(entry?.status).toBe('missed');
    });

    it('never overwrites an existing done entry', async () => {
      const created = await request(app.getHttpServer()).post('/api/habits').send(dailyHabit).expect(201);
      const habitId = (created.body as ApiSuccess<HabitData>).data.id;
      await request(app.getHttpServer()).post(`/api/habits/${habitId}/completions/${todayString()}`).expect(201);

      await sweepService.runSweep(tomorrow());

      const entry = await connection.collection('habit_completions').findOne({
        habitId: Types.ObjectId.createFromHexString(habitId),
        date: todayString(),
      });
      expect(entry?.status).toBe('done');
    });

    it('is idempotent — running twice for the same day writes exactly one entry', async () => {
      const created = await request(app.getHttpServer()).post('/api/habits').send(dailyHabit).expect(201);
      const habitId = (created.body as ApiSuccess<HabitData>).data.id;

      await sweepService.runSweep(tomorrow());
      await sweepService.runSweep(tomorrow());

      const count = await connection.collection('habit_completions').countDocuments({
        habitId: Types.ObjectId.createFromHexString(habitId),
        date: todayString(),
      });
      expect(count).toBe(1);
    });

    it('never writes an entry for a habit not due on the swept date', async () => {
      // Pick whichever single weekday today is NOT, so this Specific Days
      // habit is guaranteed not due today.
      const notToday = Object.values({ sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 }).find(
        (value) => value !== new Date().getDay(),
      ) as number;
      const dayNames = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
      const created = await request(app.getHttpServer())
        .post('/api/habits')
        .send({ ...specificDaysHabit, selectedDays: [dayNames[notToday]] })
        .expect(201);
      const habitId = (created.body as ApiSuccess<HabitData>).data.id;

      await sweepService.runSweep(tomorrow());

      const entry = await connection.collection('habit_completions').findOne({
        habitId: Types.ObjectId.createFromHexString(habitId),
        date: todayString(),
      });
      expect(entry).toBeNull();
    });
  });
});
