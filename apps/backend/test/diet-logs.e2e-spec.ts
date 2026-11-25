import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import request from 'supertest';
import { e2eMongoUri } from './support/e2e-mongo-uri';

/**
 * Story 18-05 — logging today's food (`docs/spec/spec.md#18-05`): a meal
 * eaten as planned (option) or as typed items (totalled from the food table
 * on read), extras, planned vs actual, today only (409 otherwise).
 */

interface Nutrients {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}
interface LoggedItem {
  food: string;
  amount: number;
  unit?: string;
  status: 'matched' | 'unknown';
  reason?: string;
  foodName?: string;
  grams?: number;
  nutrients?: Nutrients & { fibre: number };
}
interface MealLog {
  mealId: string;
  mealName: string;
  mealTime: string;
  kind: 'as_planned' | 'items';
  optionLabel: string | null;
  items: LoggedItem[];
  rawText: string | null;
  totals: Nutrients;
}
interface ExtraLog {
  id: string;
  items: LoggedItem[];
  rawText: string | null;
  totals: Nutrients;
}
interface DietDay {
  date: string;
  meals: { id: string; name: string }[];
  plannedTotals: Nutrients;
  logs: MealLog[];
  extras: ExtraLog[];
  actualTotals: Nutrients;
  loggedMealCount: number;
}

const ymd = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const TODAY = ymd(0);

const ADMIN_API_KEY = 'e2e-test-admin-key-diet-logs-0123456789';
const option = (label: string, kcal: number, protein: number) => ({ label, description: label, kcal, protein, carbs: 50, fat: 10 });

describe('Diet — meal logs (e2e)', () => {
  let app: INestApplication;
  let connection: Connection;
  let breakfastId: string;
  let lunchId: string;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.MONGODB_URI = e2eMongoUri('thryve_test_diet_logs');
    process.env.ADMIN_API_KEY = ADMIN_API_KEY;

    const { AppModule } = await import('../src/app.module');
    const { configureApp } = await import('../src/core/bootstrap');

    const moduleFixture = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    connection = app.get<Connection>(getConnectionToken());
    await connection.asPromise();

    await connection.collection('foods').insertMany([
      {
        name: 'Plain dosa',
        aliases: ['dosa'],
        matchKeys: ['plain dosa', 'dosa'],
        source: 'indb',
        per100g: { kcal: 380, protein: 10, carbs: 64, fat: 9, fibre: 2 },
        servings: [{ unit: 'dosa', grams: 36 }],
        defaultServing: 'dosa',
        editedFields: [],
        deletedAt: null,
      },
      {
        name: 'Whole egg',
        aliases: ['egg'],
        matchKeys: ['whole egg', 'egg'],
        source: 'usda',
        per100g: { kcal: 143, protein: 12.6, carbs: 0.7, fat: 9.5, fibre: 0 },
        servings: [{ unit: 'egg', grams: 50 }],
        defaultServing: 'egg',
        editedFields: [],
        deletedAt: null,
      },
    ]);
  }, 30000);

  afterAll(async () => {
    await app.close();
    delete process.env.MONGODB_URI;
    delete process.env.ADMIN_API_KEY;
  });

  beforeEach(async () => {
    await connection.collection('diet_plans').deleteMany({});
    await connection.collection('meal_logs').deleteMany({});
    await connection.collection('foods').deleteMany({ name: 'Kozhukattai' });
    const res = await request(app.getHttpServer())
      .put('/api/admin/diet/default')
      .set('X-Admin-Key', ADMIN_API_KEY)
      .send({
        meals: [
          { time: '08:00', name: 'Breakfast', options: [option('Vegetarian', 430, 25), option('Non-vegetarian', 500, 30)] },
          { time: '13:30', name: 'Lunch', options: [option('Vegetarian', 650, 35)] },
        ],
      })
      .expect(200);
    const meals = (res.body as { data: { meals: { id: string; name: string }[] } }).data.meals;
    breakfastId = meals.find((m) => m.name === 'Breakfast')?.id as string;
    lunchId = meals.find((m) => m.name === 'Lunch')?.id as string;
  });

  const server = () => request(app.getHttpServer());
  const putLog = (mealId: string, body: object, date = TODAY) => server().put(`/api/diet/days/${date}/meals/${mealId}/log`).send(body);
  const dayOf = (res: request.Response) => (res.body as { data: DietDay }).data;

  it('logs a meal as planned with the option eaten; planned and actual use that option', async () => {
    const day = dayOf(await putLog(breakfastId, { kind: 'as_planned', optionLabel: 'Non-vegetarian' }).expect(200));
    expect(day.logs).toHaveLength(1);
    expect(day.logs[0]).toMatchObject({ mealId: breakfastId, mealName: 'Breakfast', kind: 'as_planned', optionLabel: 'Non-vegetarian', items: [] });
    expect(day.logs[0].totals).toEqual({ kcal: 500, protein: 30, carbs: 50, fat: 10 });
    expect(day.plannedTotals.kcal).toBe(500 + 650);
    expect(day.actualTotals).toEqual({ kcal: 500, protein: 30, carbs: 50, fat: 10 });
    expect(day.loggedMealCount).toBe(1);
  });

  it('rejects an option the meal does not have (400) and a meal not in today’s plan (404)', async () => {
    await putLog(breakfastId, { kind: 'as_planned', optionLabel: 'Keto' }).expect(400);
    await putLog('64b7f0c2a1b2c3d4e5f60718', { kind: 'as_planned', optionLabel: 'Vegetarian' }).expect(404);
  });

  it('logs typed items, totalled from the food table, keeping unknown names without numbers', async () => {
    const day = dayOf(
      await putLog(lunchId, {
        kind: 'items',
        rawText: '2 eggs, 2 dosa and some kozhukattai',
        items: [
          { food: 'egg', amount: 2 },
          { food: 'dosa', amount: 2, unit: 'pieces' },
          { food: 'kozhukattai', amount: 2 },
        ],
      }).expect(200),
    );
    const log = day.logs[0];
    expect(log.kind).toBe('items');
    expect(log.rawText).toBe('2 eggs, 2 dosa and some kozhukattai');
    expect(log.items.map((i) => [i.food, i.status, i.grams])).toEqual([
      ['egg', 'matched', 100],
      ['dosa', 'matched', 72],
      ['kozhukattai', 'unknown', undefined],
    ]);
    // 100 g egg 143 kcal / 12.6 g; 72 g dosa 273.6 / 7.2
    expect(log.totals.kcal).toBeCloseTo(416.6, 1);
    expect(day.actualTotals.protein).toBeCloseTo(19.8, 1);
  });

  it('an unknown food in a past log resolves once the food is added (computed on read)', async () => {
    await putLog(lunchId, { kind: 'items', items: [{ food: 'kozhukattai', amount: 2 }] }).expect(200);
    await connection.collection('foods').insertOne({
      name: 'Kozhukattai',
      aliases: [],
      matchKeys: ['kozhukattai'],
      source: 'custom',
      per100g: { kcal: 200, protein: 4, carbs: 40, fat: 3, fibre: 1 },
      servings: [{ unit: 'piece', grams: 50 }],
      defaultServing: 'piece',
      editedFields: [],
      deletedAt: null,
    });
    const day = dayOf(await server().get(`/api/diet/days/${TODAY}`).expect(200));
    expect(day.logs[0].items[0]).toMatchObject({ status: 'matched', foodName: 'Kozhukattai', grams: 100 });
    expect(day.logs[0].totals.kcal).toBe(200);
  });

  it('changing a logged meal replaces it; clearing removes it', async () => {
    await putLog(breakfastId, { kind: 'as_planned', optionLabel: 'Vegetarian' }).expect(200);
    let day = dayOf(await putLog(breakfastId, { kind: 'items', items: [{ food: 'egg', amount: 1 }] }).expect(200));
    expect(day.logs).toHaveLength(1);
    expect(day.logs[0].kind).toBe('items');

    day = dayOf(await server().delete(`/api/diet/days/${TODAY}/meals/${breakfastId}/log`).expect(200));
    expect(day.logs).toEqual([]);
    expect(day.actualTotals.kcal).toBe(0);
  });

  it('adds and removes extras, which count toward actual totals', async () => {
    let day = dayOf(
      await server()
        .post(`/api/diet/days/${TODAY}/extras`)
        .send({ rawText: 'office tea and an egg', items: [{ food: 'egg', amount: 1 }] })
        .expect(201),
    );
    expect(day.extras).toHaveLength(1);
    expect(day.extras[0].totals.kcal).toBe(71.5);
    expect(day.actualTotals.kcal).toBe(71.5);
    expect(day.loggedMealCount).toBe(0);

    day = dayOf(await server().delete(`/api/diet/days/${TODAY}/extras/${day.extras[0].id}`).expect(200));
    expect(day.extras).toEqual([]);
  });

  it('only today can be logged or changed (409); past logs are still read', async () => {
    await putLog(breakfastId, { kind: 'as_planned', optionLabel: 'Vegetarian' }, ymd(-1)).expect(409);
    await putLog(breakfastId, { kind: 'as_planned', optionLabel: 'Vegetarian' }, ymd(1)).expect(409);
    await server().post(`/api/diet/days/${ymd(-1)}/extras`).send({ items: [{ food: 'egg', amount: 1 }] }).expect(409);
    await server().delete(`/api/diet/days/${ymd(-1)}/meals/${breakfastId}/log`).expect(409);

    // A log written yesterday (seeded directly) shows on yesterday's day.
    await connection.collection('meal_logs').insertOne({
      date: ymd(-1),
      entryType: 'meal',
      mealId: breakfastId,
      mealName: 'Breakfast',
      mealTime: '08:00',
      kind: 'as_planned',
      optionLabel: 'Vegetarian',
      planned: { kcal: 430, protein: 25, carbs: 50, fat: 10 },
      items: [],
      rawText: null,
    });
    const past = dayOf(await server().get(`/api/diet/days/${ymd(-1)}`).expect(200));
    expect(past.logs.map((l) => l.mealName)).toEqual(['Breakfast']);
    expect(past.actualTotals.kcal).toBe(430);
  });

  it('a log keeps its own meal name and option numbers after the plan changes', async () => {
    await putLog(breakfastId, { kind: 'as_planned', optionLabel: 'Vegetarian' }).expect(200);
    await server()
      .put('/api/admin/diet/default')
      .set('X-Admin-Key', ADMIN_API_KEY)
      .send({ meals: [{ id: breakfastId, time: '09:00', name: 'Late breakfast', options: [option('Vegetarian', 999, 1)] }] })
      .expect(200);
    const day = dayOf(await server().get(`/api/diet/days/${TODAY}`).expect(200));
    expect(day.logs[0]).toMatchObject({ mealName: 'Breakfast', optionLabel: 'Vegetarian' });
    expect(day.logs[0].totals.kcal).toBe(430);
  });

  it('validates the body', async () => {
    await putLog(breakfastId, { kind: 'items', items: [] }).expect(400);
    await putLog(breakfastId, { kind: 'nope' }).expect(400);
    await putLog(breakfastId, { kind: 'as_planned' }).expect(400);
  });
});
