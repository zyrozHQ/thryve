import { Test, TestingModule } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/mongoose';
import { Connection, Types } from 'mongoose';
import { e2eMongoUri } from './support/e2e-mongo-uri';
// Type-only — see seed-exercises.e2e-spec.ts for why AppModule is imported dynamically.
import type { ExerciseRefReport } from '../src/scripts/check-exercise-refs';

/**
 * Story 16-06 — a read-only check that every stored exercise id (planner,
 * workout sessions, media suggestions, the skill's pinned ids) resolves,
 * run before and after the production re-seed.
 */
describe('Exercise reference check (e2e)', () => {
  let moduleFixture: TestingModule;
  let connection: Connection;
  let checkExerciseRefs: (appContext: TestingModule, options: { knownIds?: Set<string>; pinnedIds?: string[] }) => Promise<ExerciseRefReport>;

  const kept = new Types.ObjectId();
  const gone = new Types.ObjectId();
  const custom = new Types.ObjectId();

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.MONGODB_URI = e2eMongoUri('thryve_test_check_exercise_refs');

    const { AppModule } = await import('../src/app.module');
    ({ checkExerciseRefs } = await import('../src/scripts/check-exercise-refs'));

    moduleFixture = await Test.createTestingModule({ imports: [AppModule] }).compile();
    await moduleFixture.init();
    connection = moduleFixture.get<Connection>(getConnectionToken());
    await connection.asPromise();

    const exercise = { equipments: [], bodyParts: ['Chest'], exerciseType: 'weight_reps', relatedExercises: [], sortPriority: 0 };
    await connection.collection('exercises').insertMany([
      { ...exercise, _id: kept, name: 'Kept', source: 'dataset', deletedAt: null },
      { ...exercise, _id: custom, name: 'Mine', source: 'custom', deletedAt: null },
    ]);
    await connection.collection('planner').insertOne({
      day: 'mon',
      entries: [
        { _id: new Types.ObjectId(), exerciseId: kept, sets: 3, reps: 10, weight: null, order: 0 },
        { _id: new Types.ObjectId(), exerciseId: gone, sets: 3, reps: 10, weight: null, order: 1 },
      ],
    });
    await connection.collection('workout_sessions').insertOne({ date: '2026-10-18', doneExerciseIds: [kept.toString(), gone.toString()] });
    await connection.collection('media_suggestions').insertOne({ exerciseId: gone, field: 'image', url: 'https://x/y.png', status: 'pending' });
  }, 30000);

  afterAll(async () => {
    await moduleFixture.close();
    delete process.env.MONGODB_URI;
  });

  it('reports every stored id that no exercise in the database has', async () => {
    const report = await checkExerciseRefs(moduleFixture, { pinnedIds: [kept.toString(), gone.toString()] });

    expect(report.missing).toEqual({
      planner: [gone.toString()],
      workoutSessions: [gone.toString()],
      mediaSuggestions: [gone.toString()],
      pinned: [gone.toString()],
    });
    expect(report.checked).toEqual({ planner: 2, workoutSessions: 2, mediaSuggestions: 1, pinned: 2 });
    expect(report.ok).toBe(false);
  });

  it('checks against a catalog before it is seeded, counting custom exercises as known', async () => {
    const report = await checkExerciseRefs(moduleFixture, { knownIds: new Set([kept.toString(), gone.toString()]) });

    expect(report.ok).toBe(true);
    expect(report.missing.planner).toEqual([]);
  });

  it('a custom exercise is never reported missing from the catalog', async () => {
    await connection.collection('workout_sessions').insertOne({ date: '2026-10-19', doneExerciseIds: [custom.toString()] });

    const report = await checkExerciseRefs(moduleFixture, { knownIds: new Set([kept.toString(), gone.toString()]) });

    expect(report.missing.workoutSessions).toEqual([]);
  });

  it('changes nothing', async () => {
    const before = await connection.collection('planner').find().toArray();
    await checkExerciseRefs(moduleFixture, {});
    expect(await connection.collection('planner').find().toArray()).toEqual(before);
  });
});
