import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ApiSuccess } from '@shared-types';
import { e2eMongoUri } from './support/e2e-mongo-uri';
import request from 'supertest';
import type { SeedResult } from '../src/scripts/seed-exercises';

interface ExerciseData {
  id: string;
  name: string;
  imageUrl?: string;
  videoUrl?: string;
  equipments: string[];
  bodyParts: string[];
  exerciseType: string;
  targetMuscles?: string[];
  synergistMuscles?: string[];
  sortPriority: number;
}

describe('Exercises (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    // See health.e2e-spec.ts for why env vars must be set — and AppModule
    // imported — dynamically, before any static top-level import runs.
    process.env.NODE_ENV = 'test';
    process.env.MONGODB_URI = e2eMongoUri('thryve_test_exercises');

    const { AppModule } = await import('../src/app.module');
    const { configureApp } = await import('../src/core/bootstrap');
    const { seedExercises } = await import('../src/scripts/seed-exercises');

    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    const result: SeedResult = await seedExercises(app);
    expect(result.total).toBe(5735); // Story 16-02 — dataset/catalog.json
  }, 30000);

  afterAll(async () => {
    await app.close();
    delete process.env.MONGODB_URI;
  });

  it('GET /api/exercises returns the first page with default pagination (20/page)', () => {
    return request(app.getHttpServer())
      .get('/api/exercises')
      .expect(200)
      .expect((res) => {
        const body: ApiSuccess<ExerciseData[]> = res.body;
        expect(body.data).toHaveLength(20);
        expect(body.meta?.pagination).toEqual({
          // Story 13-09 — 909 of the 5,125 seeded records are hidden.
          totalItems: 4618,
          itemsPerPage: 20,
          totalPages: Math.ceil(4618 / 20),
          currentPage: 1,
        });
      });
  });

  it('GET /api/exercises?bodyPart=Neck filters to only that category (Criterion 2)', () => {
    return request(app.getHttpServer())
      .get('/api/exercises')
      .query({ bodyPart: 'Neck', limit: 100 })
      .expect(200)
      .expect((res) => {
        const body: ApiSuccess<ExerciseData[]> = res.body;
        expect(body.meta?.pagination?.totalItems).toBe(54);
        expect(body.data.every((exercise) => exercise.bodyParts.includes('Neck'))).toBe(true);
      });
  });

  it('GET /api/exercises?search=neck filters by name, case-insensitively (Criterion 2)', () => {
    return request(app.getHttpServer())
      .get('/api/exercises')
      .query({ search: 'neck', limit: 100 })
      .expect(200)
      .expect((res) => {
        const body: ApiSuccess<ExerciseData[]> = res.body;
        expect(body.meta?.pagination?.totalItems).toBe(52);
        expect(body.data.every((exercise) => /neck/i.test(exercise.name))).toBe(true);
      });
  });

  it('GET /api/exercises?bodyPart=Neck&search=side combines both filters (Criterion 2)', () => {
    return request(app.getHttpServer())
      .get('/api/exercises')
      .query({ bodyPart: 'Neck', search: 'side', limit: 100 })
      .expect(200)
      .expect((res) => {
        const body: ApiSuccess<ExerciseData[]> = res.body;
        expect(body.meta?.pagination?.totalItems).toBe(12);
        expect(
          body.data.every((exercise) => exercise.bodyParts.includes('Neck') && /side/i.test(exercise.name)),
        ).toBe(true);
      });
  });

  it('GET /api/exercises with no bodyPart ("All") returns the full unfiltered catalog', () => {
    return request(app.getHttpServer())
      .get('/api/exercises')
      .query({ limit: 1 })
      .expect(200)
      .expect((res) => {
        const body: ApiSuccess<ExerciseData[]> = res.body;
        expect(body.meta?.pagination?.totalItems).toBe(4618);
      });
  });

  it('pagination pages through a small category without overlap (Criterion 4)', async () => {
    const firstPage = await request(app.getHttpServer())
      .get('/api/exercises')
      .query({ bodyPart: 'Neck', page: 1, limit: 10 })
      .expect(200);
    const secondPage = await request(app.getHttpServer())
      .get('/api/exercises')
      .query({ bodyPart: 'Neck', page: 2, limit: 10 })
      .expect(200);

    const firstBody: ApiSuccess<ExerciseData[]> = firstPage.body;
    const secondBody: ApiSuccess<ExerciseData[]> = secondPage.body;

    expect(firstBody.data).toHaveLength(10);
    expect(secondBody.data).toHaveLength(10);
    expect(firstBody.meta?.pagination?.totalPages).toBe(6); // ceil(54/10)
    expect(secondBody.meta?.pagination?.currentPage).toBe(2);

    const firstIds = new Set(firstBody.data.map((e) => e.id));
    const overlap = secondBody.data.filter((e) => firstIds.has(e.id));
    expect(overlap).toHaveLength(0);
  });

  // Story 16-03 — body parts that came with Lyfta's library.
  it.each(['Plyometrics', 'Weightlifting', 'Yoga', 'Full body', 'Stretching'])('GET /api/exercises?bodyPart=%s filters to that category', async (bodyPart) => {
    const res = await request(app.getHttpServer()).get('/api/exercises').query({ bodyPart, limit: 100 }).expect(200);
    const body: ApiSuccess<ExerciseData[]> = res.body;
    expect(body.meta?.pagination?.totalItems).toBeGreaterThan(0);
    expect(body.data.every((exercise) => exercise.bodyParts.includes(bodyPart))).toBe(true);
  });

  it('rejects a bodyPart outside the real 20-category taxonomy with RFC 9457 Problem Details', () => {
    return request(app.getHttpServer())
      .get('/api/exercises')
      .query({ bodyPart: 'NotARealCategory' })
      .expect(400)
      .expect('Content-Type', /application\/problem\+json/);
  });

  it('omits videoUrl/targetMuscles/synergistMuscles when absent — never null/empty (Criterion from Story 02-01, re-verified through the API)', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/exercises')
      .query({ search: 'Assisted Rotating Neck Stretch' })
      .expect(200);
    const body: ApiSuccess<ExerciseData[]> = res.body;
    const exercise = body.data.find((e) => e.id === '94b0357dd5183f73a273c963');

    expect(exercise).toBeDefined();
    expect(exercise).not.toHaveProperty('videoUrl');
    expect(exercise).not.toHaveProperty('targetMuscles');
    expect(exercise).not.toHaveProperty('synergistMuscles');
  });

  it('never surfaces relatedExercises in the response (Criterion 6)', async () => {
    const res = await request(app.getHttpServer()).get('/api/exercises').query({ bodyPart: 'Neck' }).expect(200);
    const body: ApiSuccess<ExerciseData[]> = res.body;

    for (const exercise of body.data) {
      expect(exercise).not.toHaveProperty('relatedExercises');
    }
  });

  // Story 02-03
  it('GET /api/exercises/:id returns the single exercise by its real id', () => {
    return request(app.getHttpServer())
      .get('/api/exercises/413c66431b0a3a9ea1b1c8c6')
      .expect(200)
      .expect((res) => {
        const body: ApiSuccess<ExerciseData> = res.body;
        expect(body.data.id).toBe('413c66431b0a3a9ea1b1c8c6');
        expect(body.data.name).toBe('Lying Neck Flexion');
        expect(body.data).not.toHaveProperty('relatedExercises');
      });
  });

  // Story 16-04 — Lyfta's text, on the detail only.
  it('GET /api/exercises/:id returns instructions, tips and overview', async () => {
    const res = await request(app.getHttpServer()).get('/api/exercises/413c66431b0a3a9ea1b1c8c6').expect(200);

    expect(res.body.data.instructions.length).toBeGreaterThan(0);
    expect(res.body.data.tips.length).toBeGreaterThan(0);
    expect(typeof res.body.data.overview).toBe('string');
    expect(res.body.data).not.toHaveProperty('legacyImageUrl');
  });

  it('GET /api/exercises/:id omits instructions, tips and overview when the exercise has none', async () => {
    const res = await request(app.getHttpServer()).get('/api/exercises/d1da758b1904d45c7e1894fb').expect(200);

    expect(res.body.data).not.toHaveProperty('instructions');
    expect(res.body.data).not.toHaveProperty('tips');
    expect(res.body.data).not.toHaveProperty('overview');
  });

  it("keeps the list's rows small — no instructions, tips or overview", async () => {
    const res = await request(app.getHttpServer()).get('/api/exercises').query({ bodyPart: 'Neck', limit: 100 }).expect(200);
    const body: ApiSuccess<ExerciseData[]> = res.body;

    for (const exercise of body.data) {
      expect(exercise).not.toHaveProperty('instructions');
      expect(exercise).not.toHaveProperty('tips');
      expect(exercise).not.toHaveProperty('overview');
    }
  });

  it('GET /api/exercises/:id returns 404 RFC 9457 Problem Details for a well-formed but unknown id', () => {
    return request(app.getHttpServer())
      .get('/api/exercises/000000000000000000000000')
      .expect(404)
      .expect('Content-Type', /application\/problem\+json/);
  });

  it('GET /api/exercises/:id returns 404 (not 500) RFC 9457 Problem Details for a malformed id', () => {
    return request(app.getHttpServer())
      .get('/api/exercises/not-a-valid-object-id')
      .expect(404)
      .expect('Content-Type', /application\/problem\+json/);
  });

  // Story 02-03 (user follow-up: surface related exercises on the detail
  // screen after all — supersedes spec.md#09's original "left unused" note)
  it('GET /api/exercises/:id/related resolves relatedExercises ids to full exercise summaries', () => {
    return request(app.getHttpServer())
      .get('/api/exercises/413c66431b0a3a9ea1b1c8c6/related')
      .expect(200)
      .expect((res) => {
        const body: ApiSuccess<ExerciseData[]> = res.body;
        // Story 16-02 — Lyfta's related list: 9 ids, one of them a hidden duplicate.
        expect(body.data).toHaveLength(8);
        const ids = body.data.map((exercise) => exercise.id);
        expect(ids).toContain('b8db6d0b19c6f6e56b27af31');
        const seatedNeckExtension = body.data.find((exercise) => exercise.id === 'b8db6d0b19c6f6e56b27af31');
        expect(seatedNeckExtension?.name).toBe('Seated Neck Extension');
        // Still never surfaces the raw ObjectId list itself, only resolved
        // summaries.
        for (const exercise of body.data) {
          expect(exercise).not.toHaveProperty('relatedExercises');
        }
      });
  });

  it('GET /api/exercises/:id/related returns 404 RFC 9457 Problem Details for an unknown id', () => {
    return request(app.getHttpServer())
      .get('/api/exercises/000000000000000000000000/related')
      .expect(404)
      .expect('Content-Type', /application\/problem\+json/);
  });
});
