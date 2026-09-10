import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/mongoose';
import { ApiProblemDetails, ApiSuccess } from '@shared-types';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { Connection } from 'mongoose';
import request from 'supertest';

interface HealthData {
  status: 'ok';
  db: 'connected';
}

describe('Health (e2e)', () => {
  let app: INestApplication;
  let mongod: MongoMemoryServer;
  let connection: Connection;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    // `@Module({ imports: [ConfigModule.forRoot(...)] })` evaluates eagerly
    // at class-decoration time (i.e. on `import`, not on `.compile()`), and
    // Nx auto-loads backend/.env into process.env before this task even
    // starts. So env vars must be set — and AppModule imported — dynamically,
    // in that order, rather than via a static top-level `import`.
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

    // lazyConnection means app.init() doesn't wait for the connection —
    // wait for it explicitly so the "connected" case below is deterministic.
    connection = app.get<Connection>(getConnectionToken());
    await connection.asPromise();
  });

  afterAll(async () => {
    await app.close();
    await mongod.stop();
    delete process.env.MONGODB_URI;
  });

  it('GET /api/health returns 200 with the connected status envelope when MongoDB is reachable', () => {
    return request(app.getHttpServer())
      .get('/api/health')
      .expect(200)
      .expect((res) => {
        const body: ApiSuccess<HealthData> = res.body;
        expect(body).toEqual({ data: { status: 'ok', db: 'connected' } });
      });
  });

  it('GET /api/health returns a 503 RFC 9457 Problem Details response when MongoDB is unreachable', async () => {
    await connection.close();

    await request(app.getHttpServer())
      .get('/api/health')
      .expect(503)
      .expect('Content-Type', /application\/problem\+json/)
      .expect((res) => {
        const problem: ApiProblemDetails = res.body;
        expect(problem.status).toBe(503);
        expect(typeof problem.title).toBe('string');
        expect(typeof problem.detail).toBe('string');
      });
  });
});
