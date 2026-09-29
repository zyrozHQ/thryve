import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/mongoose';
import { ApiSuccess } from '@shared-types';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { Connection } from 'mongoose';
import request from 'supertest';
import { ObjectStorageService } from '../src/core/storage/object-storage.service';

interface ProfileData {
  id: string;
  currentWeightKg: number;
  goalWeightKg: number;
  heightCm: number;
  bodyFatPercent: number;
  name: string | null;
  avatarUrl: string | null;
}

/** What `FakeObjectStorageService.createDownloadUrl` returns for `key`. */
function signedUrlFor(key: string): string {
  return `https://fake-r2.example.com/signed/${key}`;
}

const validBody = {
  currentWeightKg: 78.5,
  goalWeightKg: 72,
  heightCm: 178,
  bodyFatPercent: 18,
};

/**
 * Story 09-01 — the same fake-storage philosophy as
 * `workout-sessions.e2e-spec.ts`'s `FakeObjectStorageService` (this suite
 * never touches real Cloudflare R2); kept as its own local copy rather than
 * shared/imported, matching this repo's convention of each e2e spec owning
 * its own small test doubles.
 */
class FakeObjectStorageService implements ObjectStorageService {
  deletedKeys: string[] = [];
  signedKeys: string[] = [];
  private uploadedSizes = new Map<string, number>();
  private counter = 0;

  async createUploadUrl(keyPrefix: string, contentType: string): Promise<{ key: string; uploadUrl: string }> {
    void contentType;
    const key = `${keyPrefix}/fake-${++this.counter}`;
    return { key, uploadUrl: `https://fake-r2.example.com/upload/${key}` };
  }

  simulateClientUpload(key: string, sizeBytes = 1024): void {
    this.uploadedSizes.set(key, sizeBytes);
  }

  async confirmUpload(key: string): Promise<{ size: number }> {
    const size = this.uploadedSizes.get(key);
    if (size === undefined) throw new Error(`No object at key ${key}`);
    return { size };
  }

  /** Deterministic stand-in for a presigned GET URL; `signedKeys` records
   * each read so tests can assert URLs are minted at read time. */
  async createDownloadUrl(key: string): Promise<string> {
    this.signedKeys.push(key);
    return signedUrlFor(key);
  }

  async delete(key: string): Promise<void> {
    this.uploadedSizes.delete(key);
    this.deletedKeys.push(key);
  }

  reset(): void {
    this.deletedKeys = [];
    this.signedKeys = [];
    this.uploadedSizes.clear();
  }
}

describe('Profile (e2e)', () => {
  let app: INestApplication;
  let mongod: MongoMemoryServer;
  let connection: Connection;
  const fakeStorage = new FakeObjectStorageService();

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
    })
      .overrideProvider(ObjectStorageService)
      .useValue(fakeStorage)
      .compile();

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
    fakeStorage.reset();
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

  // Story 09-01
  describe('GET /api/profile', () => {
    it('returns 404 RFC 9457 Problem Details when no profile has been created yet', () => {
      return request(app.getHttpServer()).get('/api/profile').expect(404).expect('Content-Type', /application\/problem\+json/);
    });

    // Criterion 1: name/avatarUrl are genuinely absent (no onboarding step
    // ever sets them), not a fabricated default.
    it('returns the profile with name/avatarUrl null before either is ever set', async () => {
      await request(app.getHttpServer()).post('/api/profile/physical-baseline').send(validBody).expect(200);

      const res = await request(app.getHttpServer()).get('/api/profile').expect(200);
      const body: ApiSuccess<ProfileData> = res.body;

      expect(body.data.name).toBeNull();
      expect(body.data.avatarUrl).toBeNull();
      expect(body.data.currentWeightKg).toBe(validBody.currentWeightKg);
    });
  });

  // Story 09-01
  describe('PATCH /api/profile', () => {
    beforeEach(async () => {
      await request(app.getHttpServer()).post('/api/profile/physical-baseline').send(validBody).expect(200);
    });

    // Criterion 2/4
    it('updates the name, leaving physical-baseline fields untouched', async () => {
      const res = await request(app.getHttpServer()).patch('/api/profile').send({ name: 'Ram' }).expect(200);
      const body: ApiSuccess<ProfileData> = res.body;

      expect(body.data.name).toBe('Ram');
      expect(body.data.currentWeightKg).toBe(validBody.currentWeightKg);

      // Criterion 4: reflected immediately on a fresh read too.
      const getRes = await request(app.getHttpServer()).get('/api/profile').expect(200);
      expect((getRes.body as ApiSuccess<ProfileData>).data.name).toBe('Ram');
    });

    // Criterion 3: a physical-baseline value is editable through this same
    // endpoint too, not only the original onboarding POST.
    it('updates a physical-baseline field via a partial PATCH', async () => {
      const res = await request(app.getHttpServer()).patch('/api/profile').send({ currentWeightKg: 80 }).expect(200);
      const body: ApiSuccess<ProfileData> = res.body;

      expect(body.data.currentWeightKg).toBe(80);
      expect(body.data.goalWeightKg).toBe(validBody.goalWeightKg);
    });

    it('rejects a negative physical-baseline value with RFC 9457 Problem Details', () => {
      return request(app.getHttpServer())
        .patch('/api/profile')
        .send({ heightCm: -1 })
        .expect(400)
        .expect('Content-Type', /application\/problem\+json/);
    });
  });

  // Story 09-01 — presigned-URL avatar upload, same two-step shape as
  // Story 06-04's selfie flow.
  describe('POST /api/profile/avatar/upload-url + .../confirm', () => {
    beforeEach(async () => {
      await request(app.getHttpServer()).post('/api/profile/physical-baseline').send(validBody).expect(200);
    });

    async function uploadAndConfirm(sizeBytes = 1024): Promise<{ key: string; avatarUrl: string }> {
      const urlRes = await request(app.getHttpServer()).post('/api/profile/avatar/upload-url').send({ contentType: 'image/jpeg' }).expect(201);
      const { key }: { uploadUrl: string; key: string } = urlRes.body.data;

      fakeStorage.simulateClientUpload(key, sizeBytes);

      const confirmRes = await request(app.getHttpServer()).post('/api/profile/avatar/confirm').send({ key }).expect(201);
      return { key, avatarUrl: (confirmRes.body as ApiSuccess<{ avatarUrl: string }>).data.avatarUrl };
    }

    // Private bucket: the avatar is only ever readable through a signed,
    // expiring URL — minted on each read, never a permanent public one.
    it('confirms an avatar upload and serves it through a signed URL', async () => {
      const { key, avatarUrl } = await uploadAndConfirm();
      expect(avatarUrl).toBe(signedUrlFor(key));

      fakeStorage.signedKeys = [];
      const res = await request(app.getHttpServer()).get('/api/profile').expect(200);
      expect((res.body as ApiSuccess<ProfileData>).data.avatarUrl).toBe(signedUrlFor(key));
      expect(fakeStorage.signedKeys).toEqual([key]);
    });

    // A stored signed URL would stop working once it expires — only the key
    // is persisted.
    it('stores only the object key on the profile, never a URL', async () => {
      const { key } = await uploadAndConfirm();

      const doc = await connection.collection('profiles').findOne({});
      expect(doc?.avatarKey).toBe(key);
      expect(doc).not.toHaveProperty('avatarUrl');
    });

    it('replaces the previous avatar on a second capture, deleting the old object from storage', async () => {
      const first = await uploadAndConfirm();
      const second = await uploadAndConfirm();

      expect(second.avatarUrl).not.toBe(first.avatarUrl);
      expect(fakeStorage.deletedKeys).toEqual([first.key]);

      const res = await request(app.getHttpServer()).get('/api/profile').expect(200);
      expect((res.body as ApiSuccess<ProfileData>).data.avatarUrl).toBe(second.avatarUrl);
    });

    it('returns 400 RFC 9457 Problem Details for an unsupported content type', () => {
      return request(app.getHttpServer())
        .post('/api/profile/avatar/upload-url')
        .send({ contentType: 'text/plain' })
        .expect(400)
        .expect('Content-Type', /application\/problem\+json/);
    });

    it('returns 404 RFC 9457 Problem Details when confirming a key that was never actually uploaded', () => {
      return request(app.getHttpServer())
        .post('/api/profile/avatar/confirm')
        .send({ key: 'avatars/never-uploaded' })
        .expect(404)
        .expect('Content-Type', /application\/problem\+json/);
    });

    it('returns 400 RFC 9457 Problem Details and deletes the object when it exceeds the size limit', async () => {
      const urlRes = await request(app.getHttpServer()).post('/api/profile/avatar/upload-url').send({ contentType: 'image/jpeg' }).expect(201);
      const { key }: { key: string } = urlRes.body.data;
      fakeStorage.simulateClientUpload(key, 10 * 1024 * 1024 + 1);

      await request(app.getHttpServer()).post('/api/profile/avatar/confirm').send({ key }).expect(400).expect('Content-Type', /application\/problem\+json/);

      expect(fakeStorage.deletedKeys).toEqual([key]);
    });
  });
});
