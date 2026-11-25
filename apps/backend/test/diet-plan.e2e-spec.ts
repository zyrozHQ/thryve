import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import request from 'supertest';
import { e2eMongoUri } from './support/e2e-mongo-uri';

/**
 * Story 18-02 — the diet plan (`docs/spec/spec.md#18-02`): a default day,
 * weekday plans and date plans; the effective plan for a date is
 * date > weekday > default, each replacing the whole day.
 */

const ADMIN_API_KEY = 'e2e-test-admin-key-diet-plan-0123456789';

interface Option {
  label: string;
  description: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}
interface Meal {
  id: string;
  time: string;
  name: string;
  options: Option[];
  prepNote: string | null;
}
interface DietDay {
  date: string;
  day: string;
  source: 'default' | 'weekday' | 'date' | 'none';
  meals: Meal[];
  plannedTotals: { kcal: number; protein: number; carbs: number; fat: number };
  nextDayPrep: { time: string; mealName: string; prepNote: string }[];
}

const JS_DAY = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const dateIn = (days: number): Date => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
};
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dateStringIn = (days: number) => ymd(dateIn(days));
const weekdayIn = (days: number) => JS_DAY[dateIn(days).getDay()];

const option = (label: string, description: string, kcal: number, protein: number) => ({ label, description, kcal, protein, carbs: 10, fat: 5 });

const defaultMeals = [
  { time: '13:30', name: 'Lunch', options: [option('Vegetarian', 'Rice, sambar, paneer', 650, 35), option('Non-vegetarian', 'Rice, fish curry', 650, 38)] },
  { time: '08:00', name: 'Breakfast', options: [option('Vegetarian', '2 pesarattu, curd', 430, 25)], prepNote: null },
  { time: '17:00', name: 'Pre-workout', options: [option('Vegetarian', '1 cup sundal', 200, 13)], prepNote: 'Soak black chana tonight' },
];

describe('Diet — plan (e2e)', () => {
  let app: INestApplication;
  let connection: Connection;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.MONGODB_URI = e2eMongoUri('thryve_test_diet_plan');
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
    await connection.collection('diet_plans').deleteMany({});
    await connection.collection('diet_rules').deleteMany({});
  });

  const admin = () => request(app.getHttpServer());
  const putDefault = (meals: unknown) => admin().put('/api/admin/diet/default').set('X-Admin-Key', ADMIN_API_KEY).send({ meals });
  const putWeekday = (day: string, meals: unknown) =>
    admin().put(`/api/admin/diet/weekdays/${day}`).set('X-Admin-Key', ADMIN_API_KEY).send({ meals });
  const putDate = (date: string, meals: unknown) =>
    admin().put(`/api/admin/diet/dates/${date}`).set('X-Admin-Key', ADMIN_API_KEY).send({ meals });
  const getDay = async (date: string): Promise<DietDay> =>
    ((await request(app.getHttpServer()).get(`/api/diet/days/${date}`).expect(200)).body as { data: DietDay }).data;

  it('with no plan at all, a day is empty with source none', async () => {
    const day = await getDay(dateStringIn(0));
    expect(day).toMatchObject({ date: dateStringIn(0), day: weekdayIn(0), source: 'none', meals: [], nextDayPrep: [] });
    expect(day.plannedTotals).toEqual({ kcal: 0, protein: 0, carbs: 0, fat: 0 });
  });

  it('the default plan applies to any date, meals sorted by time, with stable ids and planned totals', async () => {
    const res = await putDefault(defaultMeals).expect(200);
    const saved = (res.body as { data: { meals: Meal[] } }).data.meals;
    expect(saved.map((m) => m.time)).toEqual(['08:00', '13:30', '17:00']);

    const day = await getDay(dateStringIn(-30));
    expect(day.source).toBe('default');
    expect(day.meals.map((m) => m.name)).toEqual(['Breakfast', 'Lunch', 'Pre-workout']);
    expect(day.meals[1].options).toHaveLength(2);
    expect(day.meals.map((m) => m.id)).toEqual(saved.map((m) => m.id));
    // first option of each meal: 430 + 650 + 200
    expect(day.plannedTotals).toEqual({ kcal: 1280, protein: 73, carbs: 30, fat: 15 });
  });

  it('keeps a meal id when the plan is saved again with it', async () => {
    const first = ((await putDefault(defaultMeals).expect(200)).body as { data: { meals: Meal[] } }).data.meals;
    const lunch = first.find((m) => m.name === 'Lunch') as Meal;
    const again = ((await putDefault([{ ...defaultMeals[0], id: lunch.id, name: 'Big lunch' }]).expect(200)).body as { data: { meals: Meal[] } }).data.meals;
    expect(again).toHaveLength(1);
    expect(again[0]).toMatchObject({ id: lunch.id, name: 'Big lunch' });
  });

  it('a weekday plan replaces the default on that weekday only, and a date plan replaces both', async () => {
    await putDefault(defaultMeals).expect(200);
    await putWeekday(weekdayIn(1), [{ time: '13:30', name: 'Fish lunch', options: [option('Non-vegetarian', 'Mathi curry', 600, 40)] }]).expect(200);
    await putDate(dateStringIn(8), [{ time: '12:00', name: 'Pongal feast', options: [option('Festival', 'One plate', 900, 20)] }]).expect(200);

    const tomorrow = await getDay(dateStringIn(1));
    expect(tomorrow.source).toBe('weekday');
    expect(tomorrow.meals.map((m) => m.name)).toEqual(['Fish lunch']);

    const sameWeekdayNextWeek = await getDay(dateStringIn(8));
    expect(sameWeekdayNextWeek.source).toBe('date');
    expect(sameWeekdayNextWeek.meals.map((m) => m.name)).toEqual(['Pongal feast']);

    expect((await getDay(dateStringIn(2))).source).toBe('default');
  });

  it('an empty date plan is an explicit day with no meals', async () => {
    await putDefault(defaultMeals).expect(200);
    await putDate(dateStringIn(3), []).expect(200);
    const day = await getDay(dateStringIn(3));
    expect(day.source).toBe('date');
    expect(day.meals).toEqual([]);
  });

  it('deleting a weekday or date plan falls back to the layer below', async () => {
    await putDefault(defaultMeals).expect(200);
    await putWeekday(weekdayIn(1), [{ time: '09:00', name: 'X', options: [option('A', 'a', 1, 1)] }]).expect(200);
    await putDate(dateStringIn(1), [{ time: '09:00', name: 'Y', options: [option('A', 'a', 1, 1)] }]).expect(200);

    await admin().delete(`/api/admin/diet/dates/${dateStringIn(1)}`).set('X-Admin-Key', ADMIN_API_KEY).expect(204);
    expect((await getDay(dateStringIn(1))).source).toBe('weekday');
    await admin().delete(`/api/admin/diet/weekdays/${weekdayIn(1)}`).set('X-Admin-Key', ADMIN_API_KEY).expect(204);
    expect((await getDay(dateStringIn(1))).source).toBe('default');
    await admin().delete(`/api/admin/diet/weekdays/${weekdayIn(1)}`).set('X-Admin-Key', ADMIN_API_KEY).expect(404);
  });

  it("returns the next day's prep notes with each day", async () => {
    await putDefault(defaultMeals).expect(200);
    await putDate(dateStringIn(1), [{ time: '13:00', name: 'Fish lunch', options: [option('A', 'Mathi', 1, 1)], prepNote: 'Buy 150 g mathi' }]).expect(200);
    const today = await getDay(dateStringIn(0));
    expect(today.nextDayPrep).toEqual([{ time: '13:00', mealName: 'Fish lunch', prepNote: 'Buy 150 g mathi' }]);
    const dayAfter = await getDay(dateStringIn(1));
    expect(dayAfter.nextDayPrep).toEqual([{ time: '17:00', mealName: 'Pre-workout', prepNote: 'Soak black chana tonight' }]);
  });

  it('lists a range with each date’s source and planned totals (≤ 93 days)', async () => {
    await putDefault(defaultMeals).expect(200);
    await putDate(dateStringIn(2), []).expect(200);
    const res = await request(app.getHttpServer()).get(`/api/diet/days?from=${dateStringIn(0)}&to=${dateStringIn(3)}`).expect(200);
    const rows = (res.body as { data: { date: string; source: string; mealCount: number; plannedTotals: { kcal: number } }[] }).data;
    expect(rows.map((r) => [r.date, r.source, r.mealCount, r.plannedTotals.kcal])).toEqual([
      [dateStringIn(0), 'default', 3, 1280],
      [dateStringIn(1), 'default', 3, 1280],
      [dateStringIn(2), 'date', 0, 0],
      [dateStringIn(3), 'default', 3, 1280],
    ]);
    await request(app.getHttpServer()).get(`/api/diet/days?from=${dateStringIn(0)}&to=${dateStringIn(94)}`).expect(400);
    await request(app.getHttpServer()).get(`/api/diet/days?from=${dateStringIn(3)}&to=${dateStringIn(0)}`).expect(400);
  });

  it('lists every plan for the admin', async () => {
    await putDefault(defaultMeals).expect(200);
    await putWeekday('tue', []).expect(200);
    await putDate(dateStringIn(5), []).expect(200);
    const res = await admin().get('/api/admin/diet/plans').set('X-Admin-Key', ADMIN_API_KEY).expect(200);
    const data = (res.body as { data: { default: { meals: Meal[] } | null; weekdays: { day: string }[]; dates: { date: string }[] } }).data;
    expect(data.default?.meals).toHaveLength(3);
    expect(data.weekdays.map((w) => w.day)).toEqual(['tue']);
    expect(data.dates.map((d) => d.date)).toEqual([dateStringIn(5)]);
  });

  it('validates meals: an option is required, times are unique and well-formed, numbers ≥ 0', async () => {
    await putDefault([{ time: '08:00', name: 'Breakfast', options: [] }]).expect(400);
    await putDefault([
      { time: '08:00', name: 'A', options: [option('A', 'a', 1, 1)] },
      { time: '08:00', name: 'B', options: [option('A', 'a', 1, 1)] },
    ]).expect(400);
    await putDefault([{ time: '8am', name: 'A', options: [option('A', 'a', 1, 1)] }]).expect(400);
    await putDefault([{ time: '08:00', name: 'A', options: [option('A', 'a', -1, 1)] }]).expect(400);
    await putWeekday('funday', []).expect(400);
    await putDate('2026-02-30', []).expect(400);
  });

  it('food rules: read by the app, written by the admin', async () => {
    let res = await request(app.getHttpServer()).get('/api/diet/rules').expect(200);
    expect((res.body as { data: { rules: string[] } }).data.rules).toEqual([]);

    await admin().put('/api/admin/diet/rules').set('X-Admin-Key', ADMIN_API_KEY).send({ rules: ['No added sugar', 'No fried food'] }).expect(200);
    res = await request(app.getHttpServer()).get('/api/diet/rules').expect(200);
    expect((res.body as { data: { rules: string[] } }).data.rules).toEqual(['No added sugar', 'No fried food']);

    await admin().put('/api/admin/diet/rules').set('X-Admin-Key', ADMIN_API_KEY).send({ rules: [''] }).expect(400);
  });

  it('admin writes need the admin key', async () => {
    await admin().put('/api/admin/diet/default').send({ meals: defaultMeals }).expect(401);
    await admin().put('/api/admin/diet/rules').send({ rules: [] }).expect(401);
  });
});
