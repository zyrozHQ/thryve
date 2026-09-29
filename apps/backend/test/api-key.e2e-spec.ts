import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import request from 'supertest';
import { e2eMongoUri } from './support/e2e-mongo-uri';

const API_KEY = 'e2e-test-api-key-0123456789abcdef';

/**
 * Production readiness — with an API key configured, every endpoint except
 * the health check needs it in `X-API-Key`. (Other specs run without one,
 * which is the development behaviour: no key configured, no check.)
 */
describe('API key (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    // See health.e2e-spec.ts for why env vars must be set — and AppModule
    // imported — dynamically, before any static top-level import runs.
    process.env.NODE_ENV = 'test';
    process.env.MONGODB_URI = e2eMongoUri('thryve_test_api_key');
    process.env.API_KEY = API_KEY;

    const { AppModule } = await import('../src/app.module');
    const { configureApp } = await import('../src/core/bootstrap');

    const moduleFixture = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
    await app.get<Connection>(getConnectionToken()).asPromise();
  });

  afterAll(async () => {
    await app.close();
    // Don't leak into other specs sharing this Jest worker.
    delete process.env.API_KEY;
  });

  it('rejects a request without the key with 401 RFC 9457 Problem Details', () => {
    return request(app.getHttpServer())
      .get('/api/weight-logs')
      .expect(401)
      .expect('Content-Type', /application\/problem\+json/);
  });

  it('rejects a wrong key', () => {
    return request(app.getHttpServer()).get('/api/weight-logs').set('X-API-Key', 'not-the-key').expect(401);
  });

  it('rejects a key that only differs in length', () => {
    return request(app.getHttpServer()).get('/api/weight-logs').set('X-API-Key', `${API_KEY}x`).expect(401);
  });

  it('accepts the right key', () => {
    return request(app.getHttpServer()).get('/api/weight-logs').set('X-API-Key', API_KEY).expect(200);
  });

  it('guards writes too', () => {
    return request(app.getHttpServer()).put('/api/weight-logs/today').send({ weightKg: 80 }).expect(401);
  });

  // An uptime monitor must be able to reach it without a secret.
  it('leaves GET /api/health open', () => {
    return request(app.getHttpServer()).get('/api/health').expect(200);
  });
});
