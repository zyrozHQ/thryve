import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getConnectionToken, getModelToken } from '@nestjs/mongoose';
import { Connection, Model } from 'mongoose';
import request from 'supertest';
import { e2eMongoUri } from './support/e2e-mongo-uri';

/**
 * Story 18-01 — the food table and meal maths (`docs/spec/spec.md#18-01`).
 * `POST /diet/calculate` turns `[{ food, amount, unit? }]` into grams and
 * nutrients from the `foods` collection; unknown foods/units come back
 * `unknown` with no numbers and the rest still total.
 */

interface CalcItem {
  input: { food: string; amount: number; unit?: string };
  status: 'matched' | 'unknown';
  reason?: 'food' | 'unit';
  foodId?: string;
  foodName?: string;
  unit?: string;
  grams?: number;
  nutrients?: { kcal: number; protein: number; carbs: number; fat: number; fibre: number };
}
interface CalcResult {
  items: CalcItem[];
  totals: { kcal: number; protein: number; carbs: number; fat: number; fibre: number };
}

const food = (name: string, extra: Record<string, unknown>) => ({
  name,
  aliases: [],
  source: 'indb',
  sourceCode: null,
  servings: [],
  defaultServing: null,
  needsReview: false,
  reviewReasons: [],
  editedFields: [],
  deletedAt: null,
  ...extra,
});

describe('Diet — food table & meal macros (e2e)', () => {
  let app: INestApplication;
  let connection: Connection;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.MONGODB_URI = e2eMongoUri('thryve_test_diet_foods');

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

  beforeEach(async () => {
    await connection.collection('foods').deleteMany({});
    await connection.collection('foods').insertMany([
      food('Plain dosa', {
        aliases: ['dosa', 'dosai'],
        matchKeys: ['plain dosa', 'dosa', 'dosai'],
        per100g: { kcal: 380, protein: 10, carbs: 64, fat: 9, fibre: 2 },
        servings: [{ unit: 'dosa', grams: 36 }],
        defaultServing: 'dosa',
      }),
      food('Sambar', {
        matchKeys: ['sambar'],
        per100g: { kcal: 97, protein: 3.4, carbs: 10.6, fat: 4, fibre: 2.4 },
        servings: [{ unit: 'bowl', grams: 257 }, { unit: 'cup', grams: 240 }],
        defaultServing: 'bowl',
      }),
      food('Whole egg', {
        source: 'usda',
        aliases: ['egg', 'eggs', 'whole eggs'],
        matchKeys: ['whole egg', 'egg'],
        per100g: { kcal: 143, protein: 12.6, carbs: 0.7, fat: 9.5, fibre: 0 },
        servings: [{ unit: 'egg', grams: 50 }],
        defaultServing: 'egg',
      }),
      food('Egg white', {
        source: 'usda',
        matchKeys: ['egg white'],
        per100g: { kcal: 52, protein: 10.9, carbs: 0.7, fat: 0.2, fibre: 0 },
        servings: [{ unit: 'egg white', grams: 33 }],
        defaultServing: 'egg white',
      }),
      food('Hidden food', {
        matchKeys: ['hidden food'],
        per100g: { kcal: 100, protein: 1, carbs: 1, fat: 1, fibre: 1 },
        servings: [],
        deletedAt: new Date(),
      }),
    ]);
  });

  const calculate = (items: unknown) =>
    request(app.getHttpServer()).post('/api/diet/calculate').send({ items });

  it('totals a typed meal: 2 egg whites, 2 whole eggs, 2 dosa and sambar', async () => {
    const res = await calculate([
      { food: 'egg whites', amount: 2 },
      { food: 'whole eggs', amount: 2 },
      { food: 'dosa', amount: 2, unit: 'pieces' },
      { food: 'Sambar', amount: 1 },
    ]).expect(200);

    const data = (res.body as { data: CalcResult }).data;
    expect(data.items.map((i) => [i.status, i.foodName, i.unit, i.grams])).toEqual([
      ['matched', 'Egg white', 'egg white', 66],
      ['matched', 'Whole egg', 'egg', 100],
      ['matched', 'Plain dosa', 'dosa', 72],
      ['matched', 'Sambar', 'bowl', 257],
    ]);
    // 66 g egg white = 34.3 kcal / 7.2 g protein; 100 g egg = 143 / 12.6;
    // 72 g dosa = 273.6 / 7.2; 257 g sambar = 249.3 / 8.7
    expect(data.items[0].nutrients).toEqual({ kcal: 34.3, protein: 7.2, carbs: 0.5, fat: 0.1, fibre: 0 });
    expect(data.totals.kcal).toBeCloseTo(700.2, 1);
    expect(data.totals.protein).toBeCloseTo(35.7, 1);
  });

  it('takes grams for any food', async () => {
    const res = await calculate([{ food: 'sambar', amount: 100, unit: 'g' }]).expect(200);
    const item = (res.body as { data: CalcResult }).data.items[0];
    expect(item.grams).toBe(100);
    expect(item.nutrients?.kcal).toBe(97);
  });

  it('returns an unknown food without numbers and still totals the rest', async () => {
    const res = await calculate([
      { food: 'kozhukattai', amount: 2 },
      { food: 'dosa', amount: 1 },
    ]).expect(200);
    const data = (res.body as { data: CalcResult }).data;
    expect(data.items[0]).toEqual({ input: { food: 'kozhukattai', amount: 2 }, status: 'unknown', reason: 'food' });
    expect(data.items[1].status).toBe('matched');
    expect(data.totals.kcal).toBeCloseTo(136.8, 1);
  });

  it('returns an unknown unit for a known food', async () => {
    const res = await calculate([{ food: 'dosa', amount: 1, unit: 'bowl' }]).expect(200);
    const item = (res.body as { data: CalcResult }).data.items[0];
    expect(item.status).toBe('unknown');
    expect(item.reason).toBe('unit');
    expect(item.foodName).toBe('Plain dosa');
    expect(item.nutrients).toBeUndefined();
  });

  it('never matches a hidden food', async () => {
    const res = await calculate([{ food: 'hidden food', amount: 1, unit: 'g' }]).expect(200);
    expect((res.body as { data: CalcResult }).data.items[0].status).toBe('unknown');
  });

  it('rejects a non-positive amount or an empty list (400)', async () => {
    await calculate([{ food: 'dosa', amount: 0 }]).expect(400);
    await calculate([]).expect(400);
    await calculate([{ amount: 1 }]).expect(400);
  });

  it('searches foods by name or alias, hiding hidden ones', async () => {
    const res = await request(app.getHttpServer()).get('/api/diet/foods?search=egg').expect(200);
    const names = (res.body as { data: { name: string }[] }).data.map((f) => f.name);
    expect(names).toEqual(['Egg white', 'Whole egg']);

    const all = await request(app.getHttpServer()).get('/api/diet/foods').expect(200);
    expect((all.body as { data: unknown[] }).data).toHaveLength(4);

    const alias = await request(app.getHttpServer()).get('/api/diet/foods?search=dosai').expect(200);
    expect((alias.body as { data: { name: string; servings: unknown[] }[] }).data[0]).toMatchObject({
      name: 'Plain dosa',
      servings: [{ unit: 'dosa', grams: 36 }],
      defaultServing: 'dosa',
    });
  });

  describe('seed', () => {
    it('upserts by name, flags outliers, and never overwrites hand-edited fields or custom foods', async () => {
      const { applyFoodSeed } = await import('../src/scripts/seed-foods');
      const { Food } = await import('../src/modules/diet/schemas/food.schema');
      const model = app.get<Model<unknown>>(getModelToken(Food.name));

      await connection.collection('foods').updateOne(
        { name: 'Plain dosa' },
        { $set: { servings: [{ unit: 'dosa', grams: 50 }], defaultServing: 'dosa', editedFields: ['servings'] } },
      );
      await connection.collection('foods').insertOne(
        food('Mom special', { source: 'custom', matchKeys: ['mom special'], per100g: { kcal: 1, protein: 1, carbs: 1, fat: 1, fibre: 1 } }),
      );

      const result = await applyFoodSeed(model as never, [
        {
          name: 'Plain dosa',
          aliases: ['dosa', 'dosai', 'plain dosai'],
          source: 'indb',
          sourceCode: 'BFP148',
          per100g: { kcal: 381, protein: 10.3, carbs: 64, fat: 9.2, fibre: 2.1 },
          servings: [{ unit: 'dosa', kcal: 137.6 }],
        },
        {
          name: 'Kofta curry',
          aliases: [],
          source: 'indb',
          sourceCode: 'ASC207',
          per100g: { kcal: 627, protein: 1.3, carbs: 10, fat: 60, fibre: 1 },
          servings: [{ unit: 'bowl', kcal: 4649 }],
        },
        {
          name: 'Mom special',
          aliases: [],
          source: 'indb',
          sourceCode: 'X',
          per100g: { kcal: 999, protein: 9, carbs: 9, fat: 9, fibre: 9 },
          servings: [],
        },
      ]);

      expect(result).toEqual({ upserted: 2, skippedCustom: 1, needsReview: ['Kofta curry'] });

      const dosa = await connection.collection('foods').findOne({ name: 'Plain dosa' });
      expect(dosa?.servings).toEqual([{ unit: 'dosa', grams: 50 }]); // hand edit kept
      expect(dosa?.per100g.kcal).toBe(381); // other fields refreshed
      expect(dosa?.aliases).toEqual(['dosa', 'dosai', 'plain dosai']);
      expect(dosa?.matchKeys).toEqual(['plain dosa', 'dosa', 'dosai', 'plain dosai']);

      const kofta = await connection.collection('foods').findOne({ name: 'Kofta curry' });
      expect(kofta?.needsReview).toBe(true);

      const mom = await connection.collection('foods').findOne({ name: 'Mom special' });
      expect(mom?.per100g.kcal).toBe(1);
    });
  });
});
