import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/mongoose';
import { ApiSuccess } from '@shared-types';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { Connection } from 'mongoose';
import request from 'supertest';

interface ProfileData {
  id: string;
  currentWeightKg: number;
  goalWeightKg: number;
  heightCm: number;
  bodyFatPercent: number;
}

const validBody = {
  currentWeightKg: 78.5,
  goalWeightKg: 72,
  heightCm: 178,
  bodyFatPercent: 18,
};

describe('Profile (e2e)', () => {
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
    await connection.collection('profiles').deleteMany({});
  });

  it('POST /api/profile/physical-baseline creates the profile on first call', () => {
    return request(app.getHttpServer())
      .post('/api/profile/physical-baseline')
      .send(validBody)
      .expect(200)
      .expect((res) => {
        const body: ApiSuccess<ProfileData> = res.body;
        expect(body.data.id).toBeDefined();
        expect(body.data.currentWeightKg).toBe(validBody.currentWeightKg);
        expect(body.data.goalWeightKg).toBe(validBody.goalWeightKg);
        expect(body.data.heightCm).toBe(validBody.heightCm);
        expect(body.data.bodyFatPercent).toBe(validBody.bodyFatPercent);
      });
  });

  it('POST /api/profile/physical-baseline upserts — a second call updates the same document, not a new one', async () => {
    const first = await request(app.getHttpServer())
      .post('/api/profile/physical-baseline')
      .send(validBody)
      .expect(200);
    const firstId = (first.body as ApiSuccess<ProfileData>).data.id;

    const updatedBody = { ...validBody, currentWeightKg: 75 };
    const second = await request(app.getHttpServer())
      .post('/api/profile/physical-baseline')
      .send(updatedBody)
      .expect(200);
    const secondBody = second.body as ApiSuccess<ProfileData>;

    expect(secondBody.data.id).toBe(firstId);
    expect(secondBody.data.currentWeightKg).toBe(75);

    const count = await connection.collection('profiles').countDocuments({});
    expect(count).toBe(1);
  });

  it('POST /api/profile/physical-baseline rejects a missing field with RFC 9457 Problem Details', () => {
    const { currentWeightKg, ...incomplete } = validBody;
    void currentWeightKg;
    return request(app.getHttpServer())
      .post('/api/profile/physical-baseline')
      .send(incomplete)
      .expect(400)
      .expect('Content-Type', /application\/problem\+json/)
      .expect((res) => {
        expect(res.body.status).toBe(400);
        expect(typeof res.body.detail).toBe('string');
      });
  });

  it('POST /api/profile/physical-baseline rejects a negative weight with RFC 9457 Problem Details', () => {
    return request(app.getHttpServer())
      .post('/api/profile/physical-baseline')
      .send({ ...validBody, currentWeightKg: -5 })
      .expect(400)
      .expect('Content-Type', /application\/problem\+json/);
  });
});
