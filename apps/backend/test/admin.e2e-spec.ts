import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import request from 'supertest';
import { e2eMongoUri } from './support/e2e-mongo-uri';

const API_KEY = 'e2e-test-api-key-0123456789abcdef';
const ADMIN_API_KEY = 'e2e-test-admin-key-0123456789abcdef';

/**
 * Story 13-01 — `/api/admin/*` needs the admin's own key in `X-Admin-Key`;
 * the iPhone app's `API_KEY` never grants admin access. The admin key also
 * opens the app's own endpoints, so the admin web app can reuse them.
 */
describe('Admin API access (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    // See health.e2e-spec.ts for why env vars must be set — and AppModule
    // imported — dynamically, before any static top-level import runs.
    process.env.NODE_ENV = 'test';
    process.env.MONGODB_URI = e2eMongoUri('thryve_test_admin');
    process.env.API_KEY = API_KEY;
    process.env.ADMIN_API_KEY = ADMIN_API_KEY;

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
    delete process.env.ADMIN_API_KEY;
  });

  describe('GET /api/admin/ping', () => {
    it('returns 200 with the admin key (Criterion 3)', () => {
      return request(app.getHttpServer())
        .get('/api/admin/ping')
        .set('X-Admin-Key', ADMIN_API_KEY)
        .expect(200)
        .expect((res) => expect(res.body.data).toEqual({ status: 'ok' }));
    });

    it('rejects a request with no key as 401 Problem Details (Criterion 2)', () => {
      return request(app.getHttpServer())
        .get('/api/admin/ping')
        .expect(401)
        .expect('Content-Type', /application\/problem\+json/);
    });

    it("rejects the app's API key — it never grants admin access (Criterion 2)", () => {
      return request(app.getHttpServer()).get('/api/admin/ping').set('X-API-Key', API_KEY).expect(401);
    });

    it('rejects the app key sent as X-Admin-Key (Criterion 2)', () => {
      return request(app.getHttpServer()).get('/api/admin/ping').set('X-Admin-Key', API_KEY).expect(401);
    });

    it('rejects a wrong admin key, even alongside a valid app key (Criterion 2)', () => {
      return request(app.getHttpServer())
        .get('/api/admin/ping')
        .set('X-API-Key', API_KEY)
        .set('X-Admin-Key', `${ADMIN_API_KEY}x`)
        .expect(401);
    });
  });

  describe('app endpoints (Criterion 4)', () => {
    it('accept the admin key', () => {
      return request(app.getHttpServer()).get('/api/planner/mon').set('X-Admin-Key', ADMIN_API_KEY).expect(200);
    });

    it('still accept the app key', () => {
      return request(app.getHttpServer()).get('/api/planner/mon').set('X-API-Key', API_KEY).expect(200);
    });

    it('still reject a request with neither key', () => {
      return request(app.getHttpServer()).get('/api/planner/mon').expect(401);
    });
  });
});
