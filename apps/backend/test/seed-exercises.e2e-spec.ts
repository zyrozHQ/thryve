import { Test, TestingModule } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { Connection, Types } from 'mongoose';
// Type-only — erased at compile time, so this doesn't trigger the eager
// `AppModule` import the dynamic-import-after-env-set dance below exists to
// avoid (see profile.e2e-spec.ts's comment for why).
import type { SeedResult } from '../src/scripts/seed-exercises';

describe('Exercise seed script (e2e)', () => {
  let moduleFixture: TestingModule;
  let mongod: MongoMemoryServer;
  let connection: Connection;
  let seedExercises: (appContext: TestingModule) => Promise<SeedResult>;
  let initialResult: SeedResult;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    // See health.e2e-spec.ts for why env vars must be set — and AppModule
    // imported — dynamically, before any static top-level import runs.
    process.env.NODE_ENV = 'test';
    process.env.MONGODB_URI = mongod.getUri('thryve_test');

    const { AppModule } = await import('../src/app.module');
    ({ seedExercises } = await import('../src/scripts/seed-exercises'));

    moduleFixture = await Test.createTestingModule({ imports: [AppModule] }).compile();
    await moduleFixture.init();

    connection = moduleFixture.get<Connection>(getConnectionToken());
    await connection.asPromise();

    // Seed once for every read-only assertion below — the dedicated
    // idempotency test re-seeds a second time itself.
    initialResult = await seedExercises(moduleFixture);
  }, 30000);

  afterAll(async () => {
    await moduleFixture.close();
    await mongod.stop();
    delete process.env.MONGODB_URI;
  });

  it('imports all 5,125 exercises (Criterion 1)', async () => {
    expect(initialResult.total).toBe(5125);

    const count = await connection.collection('exercises').countDocuments({ deletedAt: null });
    expect(count).toBe(5125);
  });

  it("stores a fully-populated record's fields intact, camelCase, keyed by the source's own id (Criterion 1)", async () => {
    const doc = await connection.collection('exercises').findOne({ _id: new Types.ObjectId('413c66431b0a3a9ea1b1c8c6') });

    expect(doc).toMatchObject({
      name: 'Lying Neck Flexion',
      imageUrl: 'https://apilyfta.com/static/GymvisualPNG/10431101-Weighted-Lying-Neck-Flexion_neck_small.png',
      videoUrl: 'https://apilyfta.com/static/GymvisualMP4/10431201-Weighted-Lying-Neck-Flexion_neck.mp4',
      equipments: ['Weighted'],
      bodyParts: ['Neck'],
      exerciseType: 'weight_reps',
      targetMuscles: ['Sternocleidomastoid'],
      synergistMuscles: ['Levator Scapulae', 'Splenius'],
      sortPriority: 1707327726,
    });
    expect(doc?.relatedExercises).toHaveLength(10);
  });

  it('omits missing video/target-muscles/synergist-muscles fields entirely — never an empty string/null (Criterion 2)', async () => {
    const doc = await connection.collection('exercises').findOne({ _id: new Types.ObjectId('94b0357dd5183f73a273c963') });

    expect(doc).not.toBeNull();
    expect(doc).not.toHaveProperty('videoUrl');
    expect(doc).not.toHaveProperty('targetMuscles');
    expect(doc).not.toHaveProperty('synergistMuscles');
    // imageUrl IS present for this record — confirms the omission is
    // per-field, not "this whole document came out sparse".
    expect(doc?.imageUrl).toBeDefined();
  });

  it('never stores description/instructions/key tips fields at all (Criterion 4)', async () => {
    const doc = await connection.collection('exercises').findOne({ _id: new Types.ObjectId('413c66431b0a3a9ea1b1c8c6') });

    expect(doc).not.toHaveProperty('instructions');
    expect(doc).not.toHaveProperty('description');
    expect(doc).not.toHaveProperty('keyTips');
  });

  it('is idempotent — re-running does not duplicate records, only updates in place (Criterion 3)', async () => {
    const result = await seedExercises(moduleFixture);

    expect(result.upsertedCount).toBe(0);
    expect(result.matchedCount).toBe(5125);

    const count = await connection.collection('exercises').countDocuments({});
    expect(count).toBe(5125);
  }, 30000);
});
