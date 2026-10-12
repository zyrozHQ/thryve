import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/mongoose';
import { Connection, Types } from 'mongoose';
import request from 'supertest';
import { e2eMongoUri } from './support/e2e-mongo-uri';

const API_KEY = 'e2e-test-api-key-0123456789abcdef';
const ADMIN_API_KEY = 'e2e-test-admin-key-0123456789abcdef';

const checkMediaUrl = jest.fn(async (url: string) =>
  url.includes('bad') ? { ok: false, reason: 'wrong_type', message: 'Not an image (got text/html)' } : { ok: true },
);

/**
 * Story 13-01 — `/api/admin/*` needs the admin's own key in `X-Admin-Key`;
 * the iPhone app's `API_KEY` never grants admin access. The admin key also
 * opens the app's own endpoints, so the admin web app can reuse them.
 */
describe('Admin API access (e2e)', () => {
  let app: INestApplication;
  let connection: Connection;

  beforeAll(async () => {
    // See health.e2e-spec.ts for why env vars must be set — and AppModule
    // imported — dynamically, before any static top-level import runs.
    process.env.NODE_ENV = 'test';
    process.env.MONGODB_URI = e2eMongoUri('thryve_test_admin');
    process.env.API_KEY = API_KEY;
    process.env.ADMIN_API_KEY = ADMIN_API_KEY;

    const { AppModule } = await import('../src/app.module');
    const { configureApp } = await import('../src/core/bootstrap');

    const { MediaUrlValidator } = await import('../src/modules/admin/media-url.validator');

    // Story 13-03 — no real network calls: any URL containing "bad" fails.
    const moduleFixture = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(MediaUrlValidator)
      .useValue({ check: checkMediaUrl })
      .compile();
    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
    connection = app.get<Connection>(getConnectionToken());
    await connection.asPromise();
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
  // Story 13-02 — the admin's exercise browser.
  describe('GET /api/admin/exercises and /stats', () => {
    const base = { exerciseType: 'weight_reps', equipments: ['Dumbbell'], relatedExercises: [], sortPriority: 0, editedFields: [] };
    const ids = {
      alpha: new Types.ObjectId(),
      bravo: new Types.ObjectId(),
      charlie: new Types.ObjectId(),
      delta: new Types.ObjectId(),
      echo: new Types.ObjectId(),
      foxtrot: new Types.ObjectId(),
    };
    const IMG = 'https://example.com/a.png';
    const VID = 'https://example.com/a.mp4';

    beforeAll(async () => {
      await connection.collection('exercises').deleteMany({});
      await connection.collection('exercises').insertMany([
        { ...base, _id: ids.alpha, name: 'Alpha Curl', bodyParts: ['Biceps'], imageUrl: IMG, videoUrl: VID, source: 'dataset', deletedAt: null },
        { ...base, _id: ids.bravo, name: 'Bravo Press', bodyParts: ['Chest'], imageUrl: IMG, source: 'dataset', deletedAt: null },
        { ...base, _id: ids.charlie, name: 'Charlie Row', bodyParts: ['Back'], videoUrl: VID, source: 'dataset', deletedAt: null },
        { ...base, _id: ids.delta, name: 'Delta Squat', bodyParts: ['Thighs'], source: 'dataset', deletedAt: null },
        { ...base, _id: ids.echo, name: 'Echo Curl', bodyParts: ['Biceps'], source: 'dataset', deletedAt: new Date() },
        // An empty string counts as missing, same as an absent field.
        { ...base, _id: ids.foxtrot, name: 'Foxtrot Curl', bodyParts: ['Biceps'], imageUrl: '', source: 'custom', deletedAt: null },
      ]);
    });

    const get = (path: string) => request(app.getHttpServer()).get(path).set('X-Admin-Key', ADMIN_API_KEY);
    const names = (res: request.Response): string[] => res.body.data.map((e: { name: string }) => e.name);

    it("lists every visible exercise, paginated, in the Library's name order (Criterion 3)", async () => {
      const res = await get('/api/admin/exercises').expect(200);
      expect(names(res)).toEqual(['Alpha Curl', 'Bravo Press', 'Charlie Row', 'Delta Squat', 'Foxtrot Curl']);
      expect(res.body.meta.pagination).toEqual({ totalItems: 5, itemsPerPage: 20, totalPages: 1, currentPage: 1 });
    });

    it('returns the admin fields for each row (Criterion 3)', async () => {
      const res = await get('/api/admin/exercises').expect(200);
      expect(res.body.data[0]).toMatchObject({
        id: ids.alpha.toString(),
        name: 'Alpha Curl',
        bodyParts: ['Biceps'],
        equipments: ['Dumbbell'],
        imageUrl: IMG,
        videoUrl: VID,
        source: 'dataset',
        hidden: false,
      });
      expect(res.body.data[4]).toMatchObject({ name: 'Foxtrot Curl', source: 'custom' });
      expect(res.body.data[4]).not.toHaveProperty('imageUrl');
    });

    it('pages through the results', async () => {
      const res = await get('/api/admin/exercises?limit=2&page=2').expect(200);
      expect(names(res)).toEqual(['Charlie Row', 'Delta Squat']);
      expect(res.body.meta.pagination).toMatchObject({ totalItems: 5, totalPages: 3, currentPage: 2 });
    });

    it.each([
      ['image', ['Charlie Row', 'Delta Squat', 'Foxtrot Curl']],
      ['video', ['Bravo Press', 'Delta Squat', 'Foxtrot Curl']],
      ['both', ['Delta Squat', 'Foxtrot Curl']],
    ])('filters missing=%s (Criterion 5)', async (missing, expected) => {
      const res = await get(`/api/admin/exercises?missing=${missing}`).expect(200);
      expect(names(res)).toEqual(expected);
    });

    it('combines search and body part (Criterion 4)', async () => {
      const res = await get('/api/admin/exercises?search=curl&bodyPart=Biceps').expect(200);
      expect(names(res)).toEqual(['Alpha Curl', 'Foxtrot Curl']);
    });

    it('includes hidden exercises, marked, only with includeHidden=true (Criterion 6)', async () => {
      const res = await get('/api/admin/exercises?search=curl&includeHidden=true').expect(200);
      expect(names(res)).toEqual(['Alpha Curl', 'Echo Curl', 'Foxtrot Curl']);
      expect(res.body.data[1].hidden).toBe(true);
    });

    it('counts each Missing option for the current filters (Criterion 5)', async () => {
      const all = await get('/api/admin/exercises/stats').expect(200);
      expect(all.body.data).toEqual({ total: 5, missingImage: 3, missingVideo: 3, missingBoth: 2 });

      const curls = await get('/api/admin/exercises/stats?search=curl').expect(200);
      expect(curls.body.data).toEqual({ total: 2, missingImage: 1, missingVideo: 1, missingBoth: 1 });

      const withHidden = await get('/api/admin/exercises/stats?includeHidden=true').expect(200);
      expect(withHidden.body.data).toEqual({ total: 6, missingImage: 4, missingVideo: 4, missingBoth: 3 });
    });

    it('rejects an unknown missing value or body part with 400', async () => {
      await get('/api/admin/exercises?missing=audio').expect(400);
      await get('/api/admin/exercises/stats?bodyPart=Tail').expect(400);
    });

    it("needs the admin key — the app key isn't enough", async () => {
      await request(app.getHttpServer()).get('/api/admin/exercises').set('X-API-Key', API_KEY).expect(401);
      await request(app.getHttpServer()).get('/api/admin/exercises/stats').set('X-API-Key', API_KEY).expect(401);
    });
  });
  // Story 13-03 — editing an exercise.
  describe('GET / PATCH /api/admin/exercises/:id', () => {
    const id = new Types.ObjectId();
    const hiddenId = new Types.ObjectId();
    const original = {
      name: 'Golf Lunge',
      bodyParts: ['Thighs'],
      equipments: ['Dumbbell'],
      exerciseType: 'weight_reps',
      targetMuscles: ['Quadriceps'],
      imageUrl: 'https://example.com/golf.png',
      videoUrl: 'https://example.com/golf.mp4',
      relatedExercises: [],
      sortPriority: 0,
      source: 'dataset',
      editedFields: [],
    };

    beforeEach(async () => {
      await connection.collection('exercises').deleteMany({ _id: { $in: [id, hiddenId] } });
      await connection.collection('exercises').insertMany([
        { ...original, _id: id, deletedAt: null },
        { ...original, _id: hiddenId, name: 'Hotel Hidden', deletedAt: new Date() },
      ]);
      checkMediaUrl.mockClear();
    });

    const patch = (body: object, target = id.toString()) =>
      request(app.getHttpServer()).patch(`/api/admin/exercises/${target}`).set('X-Admin-Key', ADMIN_API_KEY).send(body);
    const stored = () => connection.collection('exercises').findOne({ _id: id });

    it('returns one exercise, hidden ones included', async () => {
      const res = await request(app.getHttpServer()).get(`/api/admin/exercises/${hiddenId}`).set('X-Admin-Key', ADMIN_API_KEY).expect(200);
      expect(res.body.data).toMatchObject({ id: hiddenId.toString(), name: 'Hotel Hidden', hidden: true, targetMuscles: ['Quadriceps'] });
    });

    it('404s an unknown or malformed id', async () => {
      await request(app.getHttpServer()).get(`/api/admin/exercises/${new Types.ObjectId()}`).set('X-Admin-Key', ADMIN_API_KEY).expect(404);
      await request(app.getHttpServer()).get('/api/admin/exercises/nope').set('X-Admin-Key', ADMIN_API_KEY).expect(404);
      await patch({ name: 'X' }, new Types.ObjectId().toString()).expect(404);
    });

    it('saves every editable field and records each changed one in editedFields (Criteria 1, 6)', async () => {
      const res = await patch({
        name: 'Golf Reverse Lunge',
        bodyParts: ['Thighs', 'Hips'],
        equipments: ['Barbell'],
        exerciseType: 'duration',
        targetMuscles: ['Gluteus Maximus'],
        synergistMuscles: ['Hamstrings'],
        imageUrl: 'https://cdn.example.com/new.png',
        videoUrl: 'https://cdn.example.com/new.mp4',
      }).expect(200);

      expect(res.body.data).toMatchObject({
        name: 'Golf Reverse Lunge',
        bodyParts: ['Thighs', 'Hips'],
        equipments: ['Barbell'],
        exerciseType: 'duration',
        targetMuscles: ['Gluteus Maximus'],
        synergistMuscles: ['Hamstrings'],
        imageUrl: 'https://cdn.example.com/new.png',
        videoUrl: 'https://cdn.example.com/new.mp4',
      });
      expect([...res.body.data.editedFields].sort()).toEqual(
        ['bodyParts', 'equipments', 'exerciseType', 'imageUrl', 'name', 'synergistMuscles', 'targetMuscles', 'videoUrl'].sort(),
      );
      expect((await stored())?.name).toBe('Golf Reverse Lunge');
    });

    it('only records fields whose value actually changed, and keeps earlier ones', async () => {
      await patch({ name: 'Renamed' }).expect(200);
      const res = await patch({ name: 'Renamed', exerciseType: 'weight_reps', bodyParts: ['Thighs'], equipments: ['Kettlebell'] }).expect(200);
      expect([...res.body.data.editedFields].sort()).toEqual(['equipments', 'name']);
    });

    it('checks only changed, non-empty media URLs (Criterion 3)', async () => {
      await patch({ imageUrl: original.imageUrl, videoUrl: 'https://cdn.example.com/v.mp4' }).expect(200);
      expect(checkMediaUrl).toHaveBeenCalledTimes(1);
      expect(checkMediaUrl).toHaveBeenCalledWith('https://cdn.example.com/v.mp4', 'video');
    });

    it('rejects a bad media URL with 422 naming the field, and saves nothing (Criterion 3)', async () => {
      const res = await patch({ name: 'Should Not Save', imageUrl: 'https://example.com/bad.html' })
        .expect(422)
        .expect('Content-Type', /application\/problem\+json/);
      expect(res.body.errors).toEqual([{ field: 'imageUrl', message: 'Not an image (got text/html)' }]);
      expect((await stored())?.name).toBe('Golf Lunge');
    });

    it('clears a URL when sent empty, and records it (Criterion 3)', async () => {
      const res = await patch({ videoUrl: '' }).expect(200);
      expect(res.body.data).not.toHaveProperty('videoUrl');
      expect(res.body.data.editedFields).toEqual(['videoUrl']);
      expect(await stored()).not.toHaveProperty('videoUrl');
      expect(checkMediaUrl).not.toHaveBeenCalled();
    });

    it('clears a muscle list when sent empty', async () => {
      const res = await patch({ targetMuscles: [] }).expect(200);
      expect(res.body.data).not.toHaveProperty('targetMuscles');
      expect(await stored()).not.toHaveProperty('targetMuscles');
    });

    it.each([
      ['an empty name', { name: '  ' }],
      ['no body parts', { bodyParts: [] }],
      ['an unknown body part', { bodyParts: ['Tail'] }],
      ['unknown equipment', { equipments: ['Spaceship'] }],
      ['no equipment', { equipments: [] }],
      ['an unknown exercise type', { exerciseType: 'yoga' }],
      ['an unknown muscle', { synergistMuscles: ['Wings'] }],
    ])('rejects %s with 400 (Criterion 4)', async (_label, body) => {
      await patch(body).expect(400);
      expect((await stored())?.editedFields).toEqual([]);
    });

    it('edits show up in the iPhone Library on the next load (Criterion 5)', async () => {
      await patch({ name: 'Golf Split Squat', imageUrl: 'https://cdn.example.com/split.png' }).expect(200);
      const res = await request(app.getHttpServer()).get(`/api/exercises/${id}`).set('X-API-Key', API_KEY).expect(200);
      expect(res.body.data).toMatchObject({ name: 'Golf Split Squat', imageUrl: 'https://cdn.example.com/split.png' });
    });

    it("needs the admin key — the app key isn't enough", async () => {
      await request(app.getHttpServer()).patch(`/api/admin/exercises/${id}`).set('X-API-Key', API_KEY).send({ name: 'X' }).expect(401);
    });
  });
  // Story 13-04 — custom exercises and hide/unhide.
  describe('POST /api/admin/exercises and hide/unhide', () => {
    const admin = () => request(app.getHttpServer());
    const appGet = (path: string) => request(app.getHttpServer()).get(path).set('X-API-Key', API_KEY);
    const newExercise = { name: 'India Custom Plank', bodyParts: ['Waist'], exerciseType: 'duration' };

    let targetId: Types.ObjectId;
    let referrerId: Types.ObjectId;

    beforeEach(async () => {
      targetId = new Types.ObjectId();
      referrerId = new Types.ObjectId();
      const base = { equipments: ['Barbell'], exerciseType: 'weight_reps', source: 'dataset', editedFields: [], deletedAt: null };
      await connection.collection('exercises').deleteMany({ name: { $in: ['Juliet Deadlift', 'Kilo Row'] } });
      await connection.collection('exercises').insertMany([
        { ...base, _id: targetId, name: 'Juliet Deadlift', bodyParts: ['Back'], relatedExercises: [], sortPriority: 900 },
        { ...base, _id: referrerId, name: 'Kilo Row', bodyParts: ['Back'], relatedExercises: [targetId], sortPriority: 901 },
      ]);
      await connection.collection('planner').deleteMany({});
      checkMediaUrl.mockClear();
    });

    const hide = (id: Types.ObjectId | string) => admin().post(`/api/admin/exercises/${id}/hide`).set('X-Admin-Key', ADMIN_API_KEY);
    const unhide = (id: Types.ObjectId | string) => admin().post(`/api/admin/exercises/${id}/unhide`).set('X-Admin-Key', ADMIN_API_KEY);

    it('creates a custom exercise that shows in the admin and the iPhone Library (Criteria 1, 2)', async () => {
      const max = await connection.collection('exercises').find().sort({ sortPriority: -1 }).limit(1).next();
      const res = await admin()
        .post('/api/admin/exercises')
        .set('X-Admin-Key', ADMIN_API_KEY)
        .send({ ...newExercise, equipments: ['Body weight'], imageUrl: 'https://cdn.example.com/plank.png' })
        .expect(201);

      expect(res.body.data).toMatchObject({
        ...newExercise,
        equipments: ['Body weight'],
        imageUrl: 'https://cdn.example.com/plank.png',
        source: 'custom',
        editedFields: [],
        hidden: false,
      });
      expect(res.body.data.sortPriority).toBeGreaterThan(max?.sortPriority ?? 0);

      const library = await appGet('/api/exercises?search=India%20Custom').expect(200);
      expect(library.body.data.map((e: { id: string }) => e.id)).toEqual([res.body.data.id]);
    });

    it.each([
      ['no name', { bodyParts: ['Waist'], exerciseType: 'duration' }],
      ['no body part', { name: 'X', bodyParts: [], exerciseType: 'duration' }],
      ['no exercise type', { name: 'X', bodyParts: ['Waist'] }],
      ['an unknown body part', { name: 'X', bodyParts: ['Tail'], exerciseType: 'duration' }],
    ])('rejects a new exercise with %s (Criterion 1)', async (_label, body) => {
      await admin().post('/api/admin/exercises').set('X-Admin-Key', ADMIN_API_KEY).send(body).expect(400);
    });

    it("rejects a new exercise whose media URL fails the check, and creates nothing", async () => {
      await admin()
        .post('/api/admin/exercises')
        .set('X-Admin-Key', ADMIN_API_KEY)
        .send({ ...newExercise, name: 'Lima Bad Media', videoUrl: 'https://example.com/bad' })
        .expect(422);
      expect(await connection.collection('exercises').countDocuments({ name: 'Lima Bad Media' })).toBe(0);
    });

    it('hides an exercise from the Library, search, Related Exercises and the Planner add flow (Criterion 3)', async () => {
      const res = await hide(targetId).expect(200);
      expect(res.body.data.hidden).toBe(true);

      await appGet(`/api/exercises/${targetId}`).expect(404);
      const search = await appGet('/api/exercises?search=Juliet').expect(200);
      expect(search.body.data).toEqual([]);
      const related = await appGet(`/api/exercises/${referrerId}/related`).expect(200);
      expect(related.body.data).toEqual([]);
      await request(app.getHttpServer())
        .post('/api/planner/tue/exercises')
        .set('X-API-Key', API_KEY)
        .send({ exerciseId: targetId.toString() })
        .expect(404);
    });

    it('keeps a hidden exercise that is already planned showing as a normal card (Criterion 4)', async () => {
      const added = await request(app.getHttpServer())
        .post('/api/planner/tue/exercises')
        .set('X-API-Key', API_KEY)
        .send({ exerciseId: targetId.toString() })
        .expect(201);
      await hide(targetId).expect(200);

      const day = await appGet('/api/planner/tue').expect(200);
      expect(day.body.data.exercises).toEqual([expect.objectContaining({ exerciseId: targetId.toString(), name: 'Juliet Deadlift' })]);

      // Editing its sets still works too.
      await request(app.getHttpServer())
        .patch(`/api/planner/tue/exercises/${added.body.data.id}`)
        .set('X-API-Key', API_KEY)
        .send({ sets: 5 })
        .expect(200);
    });

    it('unhides an exercise everywhere (Criterion 5)', async () => {
      await hide(targetId).expect(200);
      const res = await unhide(targetId).expect(200);
      expect(res.body.data.hidden).toBe(false);

      await appGet(`/api/exercises/${targetId}`).expect(200);
      const related = await appGet(`/api/exercises/${referrerId}/related`).expect(200);
      expect(related.body.data.map((e: { id: string }) => e.id)).toEqual([targetId.toString()]);
    });

    it('404s hide/unhide of an unknown exercise', async () => {
      await hide(new Types.ObjectId()).expect(404);
      await unhide('nope').expect(404);
    });

    it("needs the admin key — the app key isn't enough", async () => {
      await admin().post('/api/admin/exercises').set('X-API-Key', API_KEY).send(newExercise).expect(401);
      await admin().post(`/api/admin/exercises/${targetId}/hide`).set('X-API-Key', API_KEY).expect(401);
    });
  });
  // Story 13-07 — reviewing imported media suggestions.
  describe('/api/admin/media-suggestions', () => {
    const admin = () => request(app.getHttpServer());
    let noImageId: Types.ObjectId;
    let filledId: Types.ObjectId;

    beforeEach(async () => {
      noImageId = new Types.ObjectId();
      filledId = new Types.ObjectId();
      const base = { bodyParts: ['Back'], equipments: ['Cable'], exerciseType: 'weight_reps', relatedExercises: [], sortPriority: 0, source: 'dataset', editedFields: [], deletedAt: null };
      await connection.collection('exercises').insertMany([
        { ...base, _id: noImageId, name: 'Mike Pulldown', videoUrl: 'https://x/m.mp4' },
        { ...base, _id: filledId, name: 'November Row', imageUrl: 'https://x/current.png' },
      ]);
      await connection.collection('media_suggestions').deleteMany({});
      checkMediaUrl.mockClear();
    });

    async function suggest(exerciseId: Types.ObjectId, field: 'image' | 'video', url: string, status = 'pending') {
      const { insertedId } = await connection
        .collection('media_suggestions')
        .insertOne({ exerciseId, field, url, status, checkedAt: new Date(), source: 'csv-import' });
      return insertedId.toString();
    }
    const approve = (id: string, body: object = {}) =>
      admin().post(`/api/admin/media-suggestions/${id}/approve`).set('X-Admin-Key', ADMIN_API_KEY).send(body);
    const exerciseDoc = (id: Types.ObjectId) => connection.collection('exercises').findOne({ _id: id });

    it('lists pending suggestions with the exercise name, field, URL and current value, plus a count (Criterion 1)', async () => {
      await suggest(noImageId, 'image', 'https://cdn.example.com/mike.png');
      await suggest(filledId, 'image', 'https://cdn.example.com/november.png');
      await suggest(filledId, 'video', 'https://cdn.example.com/old.mp4', 'rejected');

      const res = await admin().get('/api/admin/media-suggestions').set('X-Admin-Key', ADMIN_API_KEY).expect(200);

      expect(res.body.meta.pagination.totalItems).toBe(2);
      expect(res.body.data).toEqual([
        expect.objectContaining({ exerciseId: noImageId.toString(), exerciseName: 'Mike Pulldown', field: 'image', url: 'https://cdn.example.com/mike.png', status: 'pending' }),
        expect.objectContaining({ exerciseName: 'November Row', field: 'image', currentUrl: 'https://x/current.png' }),
      ]);
      expect(res.body.data[0]).not.toHaveProperty('currentUrl');
    });

    it('approve writes the URL, records editedFields, and marks the suggestion approved (Criterion 2)', async () => {
      const id = await suggest(noImageId, 'image', 'https://cdn.example.com/mike.png');

      const res = await approve(id).expect(200);

      expect(res.body.data).toMatchObject({ id, status: 'approved' });
      expect(await exerciseDoc(noImageId)).toMatchObject({ imageUrl: 'https://cdn.example.com/mike.png', editedFields: ['imageUrl'] });
      expect(checkMediaUrl).toHaveBeenCalledWith('https://cdn.example.com/mike.png', 'image');

      const missing = await admin().get('/api/admin/exercises?missing=image&search=Mike&limit=100').set('X-Admin-Key', ADMIN_API_KEY).expect(200);
      expect(missing.body.data.map((e: { id: string }) => e.id)).not.toContain(noImageId.toString());
    });

    it('reject marks the suggestion rejected so it no longer shows as pending (Criterion 3)', async () => {
      const id = await suggest(noImageId, 'image', 'https://cdn.example.com/mike.png');

      await admin().post(`/api/admin/media-suggestions/${id}/reject`).set('X-Admin-Key', ADMIN_API_KEY).expect(200);

      const pending = await admin().get('/api/admin/media-suggestions').set('X-Admin-Key', ADMIN_API_KEY).expect(200);
      expect(pending.body.data).toEqual([]);
      expect((await exerciseDoc(noImageId))?.imageUrl).toBeUndefined();
    });

    it('approves a batch and reports each result (Criterion 4)', async () => {
      const ok = await suggest(noImageId, 'image', 'https://cdn.example.com/mike.png');
      const filled = await suggest(filledId, 'image', 'https://cdn.example.com/november.png');

      const res = await admin()
        .post('/api/admin/media-suggestions/approve-batch')
        .set('X-Admin-Key', ADMIN_API_KEY)
        .send({ ids: [ok, filled] })
        .expect(200);

      expect(res.body.data).toEqual([
        { id: ok, status: 'approved' },
        { id: filled, status: 'failed', message: expect.stringContaining('already has') },
      ]);
    });

    it('re-checks the URL; a broken one is refused and stays pending (Criterion 5)', async () => {
      const id = await suggest(noImageId, 'image', 'https://cdn.example.com/bad.png');

      const res = await approve(id).expect(422);

      expect(res.body.errors).toEqual([{ field: 'imageUrl', message: 'Not an image (got text/html)' }]);
      expect((await connection.collection('media_suggestions').findOne({}))?.status).toBe('pending');
      expect((await exerciseDoc(noImageId))?.imageUrl).toBeUndefined();
    });

    it('asks before replacing a filled field: 409 unless replace is true (Criterion 6)', async () => {
      const id = await suggest(filledId, 'image', 'https://cdn.example.com/november.png');

      const conflict = await approve(id).expect(409);
      expect(conflict.body.type).toBe('/problems/media-field-filled');
      expect((await exerciseDoc(filledId))?.imageUrl).toBe('https://x/current.png');

      await approve(id, { replace: true }).expect(200);
      expect((await exerciseDoc(filledId))?.imageUrl).toBe('https://cdn.example.com/november.png');
    });

    it("can't decide a suggestion twice", async () => {
      const id = await suggest(noImageId, 'image', 'https://cdn.example.com/mike.png');
      await approve(id).expect(200);
      await approve(id).expect(409);
      await admin().post(`/api/admin/media-suggestions/${id}/reject`).set('X-Admin-Key', ADMIN_API_KEY).expect(409);
    });

    it('404s an unknown suggestion', async () => {
      await approve(new Types.ObjectId().toString()).expect(404);
      await approve('nope').expect(404);
    });

    it("needs the admin key — the app key isn't enough", async () => {
      await admin().get('/api/admin/media-suggestions').set('X-API-Key', API_KEY).expect(401);
    });
  });
});
