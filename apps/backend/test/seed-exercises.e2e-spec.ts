import { Test, TestingModule } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/mongoose';
import { e2eMongoUri } from './support/e2e-mongo-uri';
import { Connection, Types } from 'mongoose';
// Type-only — erased at compile time, so this doesn't trigger the eager
// `AppModule` import the dynamic-import-after-env-set dance below exists to
// avoid (see profile.e2e-spec.ts's comment for why).
import type { SeedResult, SourceExercise } from '../src/scripts/seed-exercises';
import { join } from 'path';

// Story 16-02 — the seed reads dataset/catalog.json (Lyfta merged onto the
// old catalog by dataset/scripts/build_lyfta_catalog.py).
const TOTAL = 5735;
const VISIBLE = 4618;
const OLD_CATALOG = join(__dirname, '../../../dataset/massaged_excersise.json');

describe('Exercise seed script (e2e)', () => {
  let moduleFixture: TestingModule;
  let connection: Connection;
  let seedExercises: (appContext: TestingModule, sources?: SourceExercise[]) => Promise<SeedResult>;
  let loadSourceExercises: (path?: string) => SourceExercise[];
  let initialResult: SeedResult;

  beforeAll(async () => {
    // See health.e2e-spec.ts for why env vars must be set — and AppModule
    // imported — dynamically, before any static top-level import runs.
    process.env.NODE_ENV = 'test';
    process.env.MONGODB_URI = e2eMongoUri('thryve_test_seed_exercises');

    const { AppModule } = await import('../src/app.module');
    ({ seedExercises, loadSourceExercises } = await import('../src/scripts/seed-exercises'));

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
    delete process.env.MONGODB_URI;
  });

  it('imports every exercise in the catalog, the hidden ones hidden (Criterion 1)', async () => {
    expect(initialResult.total).toBe(TOTAL);

    expect(await connection.collection('exercises').countDocuments()).toBe(TOTAL);
    expect(await connection.collection('exercises').countDocuments({ deletedAt: null })).toBe(VISIBLE);
  });

  it("stores a fully-populated record's fields intact, camelCase, keyed by the source's own id (Criterion 1)", async () => {
    const doc = await connection.collection('exercises').findOne({ _id: new Types.ObjectId('413c66431b0a3a9ea1b1c8c6') });

    expect(doc).toMatchObject({
      name: 'Lying Neck Flexion',
      imageUrl: 'https://lyfta.app/images/exercises/10431101.png',
      videoUrl: 'https://lyftaweb.s3.us-east-2.amazonaws.com/GymvisualMP4/10431201.mp4',
      equipments: ['Weighted'],
      bodyParts: ['Neck'],
      exerciseType: 'weight_reps',
      targetMuscles: ['Sternocleidomastoid'],
      synergistMuscles: ['Levator Scapulae', 'Splenius'],
      sortPriority: 1707327726,
    });
    expect(doc?.relatedExercises.length).toBeGreaterThan(0);
  });

  it("stores Lyfta's id and keeps the old media as legacy URLs (Story 16-02)", async () => {
    const doc = await connection.collection('exercises').findOne({ _id: new Types.ObjectId('413c66431b0a3a9ea1b1c8c6') });

    expect(doc).toMatchObject({
      lyftaId: '288',
      legacyImageUrl: 'https://apilyfta.com/static/GymvisualPNG/10431101-Weighted-Lying-Neck-Flexion_neck_small.png',
      legacyVideoUrl: 'https://apilyfta.com/static/GymvisualMP4/10431201-Weighted-Lying-Neck-Flexion_neck.mp4',
    });
  });

  it('omits missing video/target-muscles/synergist-muscles fields entirely — never an empty string/null (Criterion 2)', async () => {
    const doc = await connection.collection('exercises').findOne({ _id: new Types.ObjectId('94b0357dd5183f73a273c963') });

    expect(doc).not.toBeNull();
    expect(doc).not.toHaveProperty('videoUrl');
    expect(doc).not.toHaveProperty('targetMuscles');
    expect(doc).not.toHaveProperty('synergistMuscles');
    expect(doc).not.toHaveProperty('legacyVideoUrl');
    // imageUrl IS present for this record — confirms the omission is
    // per-field, not "this whole document came out sparse".
    expect(doc?.imageUrl).toBeDefined();
  });

  it('stores instructions, tips and overview from Lyfta (Story 16-02)', async () => {
    const doc = await connection.collection('exercises').findOne({ _id: new Types.ObjectId('413c66431b0a3a9ea1b1c8c6') });

    expect(doc?.instructions.length).toBeGreaterThan(0);
    expect(doc?.tips.length).toBeGreaterThan(0);
    expect(doc?.overview).toEqual(expect.stringContaining('Lying Neck Flexion'));
  });

  it("omits instructions, tips, overview and Lyfta's id for an exercise Lyfta doesn't have (Story 16-02)", async () => {
    const doc = await connection.collection('exercises').findOne({ _id: new Types.ObjectId('d1da758b1904d45c7e1894fb') });

    expect(doc).not.toBeNull();
    expect(doc).not.toHaveProperty('instructions');
    expect(doc).not.toHaveProperty('tips');
    expect(doc).not.toHaveProperty('overview');
    expect(doc).not.toHaveProperty('lyftaId');
  });

  it('is idempotent — re-running does not duplicate records, only updates in place (Criterion 3)', async () => {
    // `updatedAt` is bumped on every upsert; everything else must stay as it was.
    const snapshot = async () =>
      (await connection.collection('exercises').find({}, { projection: { updatedAt: 0 } }).sort({ _id: 1 }).toArray()).map((d) =>
        JSON.stringify(d),
      );
    const before = await snapshot();

    const result = await seedExercises(moduleFixture);

    expect(result.upsertedCount).toBe(0);
    expect(result.matchedCount).toBe(TOTAL);
    expect(await snapshot()).toEqual(before);

    const count = await connection.collection('exercises').countDocuments({});
    expect(count).toBe(TOTAL);
  }, 30000);

  // Story 16-02 — the switch from the old catalog keeps every id.
  it('re-seeding a database that holds the old catalog keeps every exercise and its id', async () => {
    const old = loadSourceExercises(OLD_CATALOG);
    await connection.collection('exercises').deleteMany({});
    await seedExercises(moduleFixture, old);
    const plannedId = new Types.ObjectId('413c66431b0a3a9ea1b1c8c6');
    expect((await connection.collection('exercises').findOne({ _id: plannedId }))?.imageUrl).toContain('apilyfta.com');

    await seedExercises(moduleFixture);

    const ids = (await connection.collection('exercises').find({}, { projection: { _id: 1 } }).toArray()).map((d) => d._id.toString());
    const present = new Set(ids);
    expect(old.filter((source) => !present.has(source.id))).toEqual([]);
    expect(ids).toHaveLength(TOTAL);
    expect(await connection.collection('exercises').findOne({ _id: plannedId })).toMatchObject({ name: 'Lying Neck Flexion', lyftaId: '288' });
  }, 60000);
  // Story 13-01 — admin edits must survive a re-seed.
  describe('re-seed protection', () => {
    const EDITED_ID = new Types.ObjectId('413c66431b0a3a9ea1b1c8c6');
    const UNTOUCHED_ID = new Types.ObjectId('94b0357dd5183f73a273c963');

    it("marks seeded exercises as source 'dataset' with no edited fields (Criterion 5)", async () => {
      const doc = await connection.collection('exercises').findOne({ _id: UNTOUCHED_ID });
      expect(doc?.source).toBe('dataset');
      expect(doc?.editedFields).toEqual([]);
    });

    it('never overwrites hand-edited instructions or tips (Story 16-02)', async () => {
      await connection
        .collection('exercises')
        .updateOne({ _id: EDITED_ID }, { $set: { instructions: ['My own step.'], tips: ['Mine.'], editedFields: ['instructions', 'tips'] } });

      await seedExercises(moduleFixture);

      expect(await connection.collection('exercises').findOne({ _id: EDITED_ID })).toMatchObject({
        instructions: ['My own step.'],
        tips: ['Mine.'],
      });
      await connection.collection('exercises').updateOne({ _id: EDITED_ID }, { $set: { editedFields: [] } });
      await seedExercises(moduleFixture);
    }, 30000);

    it('never overwrites a field listed in editedFields, but still updates the rest (Criterion 5)', async () => {
      await connection.collection('exercises').updateOne(
        { _id: EDITED_ID },
        { $set: { imageUrl: 'https://example.com/admin-picked.png', name: 'Drifted Name', editedFields: ['imageUrl'] } },
      );

      await seedExercises(moduleFixture);

      const doc = await connection.collection('exercises').findOne({ _id: EDITED_ID });
      expect(doc?.imageUrl).toBe('https://example.com/admin-picked.png');
      expect(doc?.editedFields).toEqual(['imageUrl']);
      // `name` wasn't hand-edited, so the dataset value wins as before.
      expect(doc?.name).toBe('Lying Neck Flexion');
    }, 30000);

    it("never touches a 'custom' exercise (Criterion 5)", async () => {
      const customId = new Types.ObjectId();
      await connection.collection('exercises').insertOne({
        _id: customId,
        name: 'My Custom Move',
        equipments: ['Body weight'],
        bodyParts: ['Core'],
        exerciseType: 'reps_only',
        relatedExercises: [],
        sortPriority: 0,
        source: 'custom',
        editedFields: [],
        deletedAt: null,
      });
      // A custom document sharing a dataset id is the worst case: the seed
      // must still leave it alone.
      await connection.collection('exercises').updateOne({ _id: UNTOUCHED_ID }, { $set: { source: 'custom', name: 'Now Mine' } });

      await seedExercises(moduleFixture);

      expect(await connection.collection('exercises').findOne({ _id: customId })).toMatchObject({ name: 'My Custom Move', source: 'custom' });
      expect(await connection.collection('exercises').findOne({ _id: UNTOUCHED_ID })).toMatchObject({ name: 'Now Mine', source: 'custom' });
    }, 30000);

    // Story 13-09 — hiding from the source, and never unhiding.
    describe('hidden exercises', () => {
      const source = (id: Types.ObjectId, extra: Partial<SourceExercise> = {}): SourceExercise => ({
        id: id.toString(),
        name: 'Seed Hide Test',
        equipments: ['Body weight'],
        body_parts: ['Waist'],
        exercise_type: 'weight_reps',
        related_exercises: [],
        sortPriority: 1,
        ...extra,
      });
      const find = (id: Types.ObjectId) => connection.collection('exercises').findOne({ _id: id });

      it('inserts an exercise the source marks hidden as hidden, and an unmarked one as visible', async () => {
        const hiddenId = new Types.ObjectId();
        const visibleId = new Types.ObjectId();
        await seedExercises(moduleFixture, [source(hiddenId, { hidden: true, hidden_reason: 'anatomy' }), source(visibleId)]);

        expect((await find(hiddenId))?.deletedAt).toBeInstanceOf(Date);
        expect((await find(visibleId))?.deletedAt).toBeNull();
        expect(await find(hiddenId)).not.toHaveProperty('hidden');
        expect(await find(hiddenId)).not.toHaveProperty('hidden_reason');
      });

      it('hides an existing visible exercise the source now marks hidden, still updating its other fields', async () => {
        const id = new Types.ObjectId();
        await seedExercises(moduleFixture, [source(id)]);
        await seedExercises(moduleFixture, [source(id, { name: 'Renamed', hidden: true })]);

        const doc = await find(id);
        expect(doc?.deletedAt).toBeInstanceOf(Date);
        expect(doc?.name).toBe('Renamed');
      });

      it('keeps the original hide date of an exercise that is already hidden', async () => {
        const id = new Types.ObjectId();
        const hiddenAt = new Date('2026-01-01T00:00:00Z');
        await seedExercises(moduleFixture, [source(id)]);
        await connection.collection('exercises').updateOne({ _id: id }, { $set: { deletedAt: hiddenAt } });

        await seedExercises(moduleFixture, [source(id, { hidden: true })]);

        expect((await find(id))?.deletedAt).toEqual(hiddenAt);
      });

      it('never unhides an exercise hidden in the admin', async () => {
        const id = new Types.ObjectId();
        await seedExercises(moduleFixture, [source(id)]);
        await connection.collection('exercises').updateOne({ _id: id }, { $set: { deletedAt: new Date(), editedFields: ['hidden'] } });

        await seedExercises(moduleFixture, [source(id)]);

        expect((await find(id))?.deletedAt).toBeInstanceOf(Date);
      });

      it('never unhides an exercise hidden before hiding was tracked (no editedFields entry)', async () => {
        const id = new Types.ObjectId();
        await seedExercises(moduleFixture, [source(id)]);
        await connection.collection('exercises').updateOne({ _id: id }, { $set: { deletedAt: new Date() } });

        await seedExercises(moduleFixture, [source(id)]);

        expect((await find(id))?.deletedAt).toBeInstanceOf(Date);
      });

      it('records why the seed hid an exercise', async () => {
        const id = new Types.ObjectId();
        await seedExercises(moduleFixture, [source(id, { hidden: true, hidden_reason: 'no-media' })]);

        expect((await find(id))?.hiddenReason).toBe('no-media');
      });

      it('unhides an exercise the seed hid once the source no longer marks it hidden (Story 16-02)', async () => {
        const id = new Types.ObjectId();
        await seedExercises(moduleFixture, [source(id, { hidden: true, hidden_reason: 'numeric-equipment' })]);

        await seedExercises(moduleFixture, [source(id, { equipments: ['EZ Barbell'] })]);

        const doc = await find(id);
        expect(doc?.deletedAt).toBeNull();
        expect(doc).not.toHaveProperty('hiddenReason');
      });

      it('marks an exercise already hidden for a source reason as seed-hidden', async () => {
        const id = new Types.ObjectId();
        await seedExercises(moduleFixture, [source(id)]);
        await connection.collection('exercises').updateOne({ _id: id }, { $set: { deletedAt: new Date() } });

        await seedExercises(moduleFixture, [source(id, { hidden: true, hidden_reason: 'duplicate' })]);

        expect((await find(id))?.hiddenReason).toBe('duplicate');
      });

      it("doesn't re-hide an exercise the admin unhid", async () => {
        const id = new Types.ObjectId();
        await seedExercises(moduleFixture, [source(id, { hidden: true })]);
        await connection.collection('exercises').updateOne({ _id: id }, { $set: { deletedAt: null, editedFields: ['hidden'] } });

        await seedExercises(moduleFixture, [source(id, { hidden: true })]);

        expect((await find(id))?.deletedAt).toBeNull();
      });
    });

    it('still updates an untouched exercise from the dataset (Criterion 6)', async () => {
      const id = new Types.ObjectId('413c66431b0a3a9ea1b1c8c6');
      const other = await connection.collection('exercises').findOne({ _id: { $nin: [id, UNTOUCHED_ID] }, source: 'dataset' });
      await connection.collection('exercises').updateOne({ _id: other?._id }, { $set: { name: 'Drifted' } });

      await seedExercises(moduleFixture);

      const reseeded = await connection.collection('exercises').findOne({ _id: other?._id });
      expect(reseeded?.name).toBe(other?.name);
    }, 30000);
  });
});
