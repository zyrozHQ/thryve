import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import request from 'supertest';
import { e2eMongoUri } from './support/e2e-mongo-uri';

/**
 * Story 18-03 — editing the food table from the admin app
 * (`docs/spec/spec.md#18-03`): list with Needs review, add custom foods,
 * edit (recorded in `editedFields` so a re-seed keeps it), and the
 * "Unknown in logs" list that an alias resolves.
 */

const ADMIN_API_KEY = 'e2e-test-admin-key-diet-foods-0123456789';

interface AdminFood {
  id: string;
  name: string;
  aliases: string[];
  source: string;
  per100g: { kcal: number; protein: number; carbs: number; fat: number; fibre: number };
  servings: { unit: string; grams: number }[];
  defaultServing: string | null;
  needsReview: boolean;
  reviewReasons: string[];
  editedFields: string[];
}

const ymd = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

describe('Diet — admin food table (e2e)', () => {
  let app: INestApplication;
  let connection: Connection;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.MONGODB_URI = e2eMongoUri('thryve_test_diet_admin_foods');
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

  beforeEach(async () => {
    await connection.collection('foods').deleteMany({});
    await connection.collection('meal_logs').deleteMany({});
    await connection.collection('foods').insertMany([
      {
        name: 'Plain dosa',
        aliases: ['dosa'],
        matchKeys: ['plain dosa', 'dosa'],
        source: 'indb',
        sourceCode: 'BFP148',
        per100g: { kcal: 380, protein: 10, carbs: 64, fat: 9, fibre: 2 },
        servings: [{ unit: 'dosa', grams: 36 }],
        defaultServing: 'dosa',
        needsReview: false,
        reviewReasons: [],
        editedFields: [],
        deletedAt: null,
      },
      {
        name: 'Paneer',
        aliases: [],
        matchKeys: ['paneer'],
        source: 'custom',
        sourceCode: 'estimate',
        per100g: { kcal: 265, protein: 18.3, carbs: 1.2, fat: 20.8, fibre: 0 },
        servings: [{ unit: 'piece', grams: 25 }],
        defaultServing: 'piece',
        needsReview: true,
        reviewReasons: ['estimated — check'],
        editedFields: [],
        deletedAt: null,
      },
    ]);
  });

  const admin = () => request(app.getHttpServer());
  const withKey = (r: request.Test) => r.set('X-Admin-Key', ADMIN_API_KEY);
  const list = async (query = '') =>
    ((await withKey(admin().get(`/api/admin/diet/foods${query}`)).expect(200)).body as { data: AdminFood[] }).data;

  it('lists foods with a Needs review filter', async () => {
    expect((await list()).map((f) => f.name)).toEqual(['Paneer', 'Plain dosa']);
    expect((await list('?needsReview=true')).map((f) => f.name)).toEqual(['Paneer']);
    expect((await list('?search=dos')).map((f) => f.name)).toEqual(['Plain dosa']);
  });

  it('adds a custom food that calculate then matches by name and alias', async () => {
    const res = await withKey(admin().post('/api/admin/diet/foods'))
      .send({
        name: 'Kozhukattai',
        aliases: ['modak'],
        per100g: { kcal: 200, protein: 4, carbs: 40, fat: 3, fibre: 1 },
        servings: [{ unit: 'piece', grams: 50 }],
        defaultServing: 'piece',
      })
      .expect(201);
    const created = (res.body as { data: AdminFood }).data;
    expect(created).toMatchObject({ name: 'Kozhukattai', source: 'custom', needsReview: false });

    const calc = await admin().post('/api/diet/calculate').send({ items: [{ food: 'modak', amount: 2 }] }).expect(200);
    expect((calc.body as { data: { items: { foodName: string; grams: number }[] } }).data.items[0]).toMatchObject({
      foodName: 'Kozhukattai',
      grams: 100,
    });
  });

  it('rejects a duplicate name (409) and a default serving that is not a serving (400)', async () => {
    const body = { name: 'Plain dosa', aliases: [], per100g: { kcal: 1, protein: 1, carbs: 1, fat: 1, fibre: 0 }, servings: [] };
    await withKey(admin().post('/api/admin/diet/foods')).send(body).expect(409);
    await withKey(admin().post('/api/admin/diet/foods'))
      .send({ ...body, name: 'Other', servings: [{ unit: 'cup', grams: 200 }], defaultServing: 'bowl' })
      .expect(400);
  });

  it('edits a seeded food, records the edited fields and keeps match keys in step', async () => {
    const dosa = (await list('?search=dosa'))[0];
    const res = await withKey(admin().patch(`/api/admin/diet/foods/${dosa.id}`))
      .send({ aliases: ['dosa', 'dosai'], servings: [{ unit: 'dosa', grams: 50 }] })
      .expect(200);
    const updated = (res.body as { data: AdminFood }).data;
    expect(updated.servings).toEqual([{ unit: 'dosa', grams: 50 }]);
    expect(updated.editedFields.sort()).toEqual(['aliases', 'servings']);

    const calc = await admin().post('/api/diet/calculate').send({ items: [{ food: 'dosai', amount: 1 }] }).expect(200);
    expect((calc.body as { data: { items: { grams: number }[] } }).data.items[0].grams).toBe(50);
  });

  it('marking a food reviewed clears its flag', async () => {
    const paneer = (await list('?needsReview=true'))[0];
    const res = await withKey(admin().patch(`/api/admin/diet/foods/${paneer.id}`)).send({ needsReview: false }).expect(200);
    expect((res.body as { data: AdminFood }).data).toMatchObject({ needsReview: false, reviewReasons: [] });
    expect(await list('?needsReview=true')).toEqual([]);
  });

  it('404 for an unknown food id', async () => {
    await withKey(admin().patch('/api/admin/diet/foods/64b7f0c2a1b2c3d4e5f60718')).send({ needsReview: false }).expect(404);
  });

  it('lists unknown food names from logs, most frequent first, and an alias resolves one', async () => {
    await connection.collection('meal_logs').insertMany([
      { date: ymd(), entryType: 'extra', kind: 'items', items: [{ food: 'kozhukattai', amount: 2, unit: null }, { food: 'dosa', amount: 1, unit: null }] },
      { date: ymd(), entryType: 'extra', kind: 'items', items: [{ food: 'Kozhukattai', amount: 1, unit: null }, { food: 'sukku malli', amount: 1, unit: null }] },
    ]);
    let res = await withKey(admin().get('/api/admin/diet/unknown-foods')).expect(200);
    expect((res.body as { data: { name: string; count: number }[] }).data.map((u) => [u.name, u.count])).toEqual([
      ['kozhukattai', 2],
      ['sukku malli', 1],
    ]);

    const dosa = (await list('?search=dosa'))[0];
    await withKey(admin().patch(`/api/admin/diet/foods/${dosa.id}`)).send({ aliases: ['dosa', 'kozhukattai'] }).expect(200);
    res = await withKey(admin().get('/api/admin/diet/unknown-foods')).expect(200);
    expect((res.body as { data: { name: string }[] }).data.map((u) => u.name)).toEqual(['sukku malli']);
  });

  it('admin food routes need the admin key', async () => {
    await admin().get('/api/admin/diet/foods').expect(401);
    await admin().post('/api/admin/diet/foods').send({}).expect(401);
  });
});
