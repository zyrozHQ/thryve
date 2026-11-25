import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import request from 'supertest';
import { e2eMongoUri } from './support/e2e-mongo-uri';

/**
 * Story 19-06 — a habit linked to Apple Health steps with a target
 * (`docs/spec/spec.md#19-06`). The ticking itself happens on the phone;
 * the backend stores and returns the link.
 */

describe('Habits — Apple Health link (e2e)', () => {
  let app: INestApplication;
  let connection: Connection;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.MONGODB_URI = e2eMongoUri('thryve_test_habits_health_link');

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

  const base = { name: 'Steps', icon: 'flame', repeat: 'daily', timeOfDay: '20:00' };
  const server = () => request(app.getHttpServer());

  it('stores a steps link with a target, changes it, and null clears it', async () => {
    const created = await server().post('/api/habits').send({ ...base, healthLink: { metric: 'steps', target: 8000 } }).expect(201);
    const habit = (created.body as { data: { id: string; healthLink: unknown } }).data;
    expect(habit.healthLink).toEqual({ metric: 'steps', target: 8000 });

    let res = await server().patch(`/api/habits/${habit.id}`).send({ healthLink: { metric: 'steps', target: 10000 } }).expect(200);
    expect((res.body as { data: { healthLink: unknown } }).data.healthLink).toEqual({ metric: 'steps', target: 10000 });

    res = await server().patch(`/api/habits/${habit.id}`).send({ note: '10,000 steps' }).expect(200);
    expect((res.body as { data: { healthLink: unknown } }).data.healthLink).toEqual({ metric: 'steps', target: 10000 });

    res = await server().patch(`/api/habits/${habit.id}`).send({ healthLink: null }).expect(200);
    expect((res.body as { data: Record<string, unknown> }).data.healthLink).toBeUndefined();
  });

  it('a habit without a link has none', async () => {
    const res = await server().post('/api/habits').send(base).expect(201);
    expect((res.body as { data: Record<string, unknown> }).data.healthLink).toBeUndefined();
  });

  it('rejects other metrics and silly targets (400)', async () => {
    await server().post('/api/habits').send({ ...base, healthLink: { metric: 'sleep', target: 8 } }).expect(400);
    await server().post('/api/habits').send({ ...base, healthLink: { metric: 'steps', target: 0 } }).expect(400);
    await server().post('/api/habits').send({ ...base, healthLink: { metric: 'steps', target: 500000 } }).expect(400);
  });
});
