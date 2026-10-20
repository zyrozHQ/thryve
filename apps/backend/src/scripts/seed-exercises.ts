import { Logger } from '@nestjs/common';
import type { INestApplicationContext } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { getModelToken } from '@nestjs/mongoose';
import { readFileSync } from 'fs';
import { join } from 'path';
import { AnyBulkWriteOperation, Model, Types } from 'mongoose';
import { AppModule } from '../app.module';
import { Exercise, ExerciseDocument } from '../modules/exercises/schemas/exercise.schema';

/** Shape of one record in `dataset/catalog.json` — snake_case, as written by
 * `dataset/scripts/build_lyfta_catalog.py` (Story 16-01). */
interface SourceExercise {
  id: string;
  name: string;
  image_url?: string | null;
  video_url?: string | null;
  equipments: string[];
  body_parts: string[];
  exercise_type: string;
  target_muscles?: string[] | null;
  synergist_muscles?: string[] | null;
  related_exercises: string[];
  sortPriority: number;
  /** Story 13-09 — set by `dataset/scripts/clean_catalog.py`. */
  hidden?: boolean;
  hidden_reason?: string;
  /** Story 16-01 — Lyfta's data, and the media URLs the catalog had before. */
  lyfta_id?: string | null;
  instructions?: string[] | null;
  tips?: string[] | null;
  overview?: string | null;
  legacy_image_url?: string | null;
  legacy_video_url?: string | null;
}

interface SourceDataset {
  exercises: SourceExercise[];
  count: number;
}

// scripts/ -> src/ -> backend/ -> apps/ -> repo root -> dataset/
const DATASET_PATH = join(__dirname, '../../../../dataset/catalog.json');

export type { SourceExercise };

export function loadSourceExercises(path = DATASET_PATH): SourceExercise[] {
  const raw = readFileSync(path, 'utf-8');
  const parsed = JSON.parse(raw) as SourceDataset;
  return parsed.exercises;
}

/**
 * Maps one source record to this app's camelCase schema. The source's own
 * `id` (already valid 24-hex ObjectId format) becomes the document's `_id`
 * directly — no auto-generated id — so re-running the seed upserts the same
 * documents instead of creating duplicates (Criterion 3).
 *
 * Criterion 2: a field absent in the source (missing key, `null`, empty
 * string, or empty array) is omitted from the returned object entirely,
 * never written as `''`/`null`/`[]` — falsy in JS covers all of those, so a
 * single truthiness check is enough.
 */
export function toExerciseDocument(source: SourceExercise): Partial<Exercise> & { _id: Types.ObjectId } {
  const doc: Partial<Exercise> & { _id: Types.ObjectId } = {
    _id: new Types.ObjectId(source.id),
    name: source.name,
    equipments: source.equipments,
    bodyParts: source.body_parts,
    exerciseType: source.exercise_type,
    relatedExercises: source.related_exercises.map((id) => new Types.ObjectId(id)),
    sortPriority: source.sortPriority,
  };
  if (source.image_url) doc.imageUrl = source.image_url;
  if (source.video_url) doc.videoUrl = source.video_url;
  if (source.target_muscles?.length) doc.targetMuscles = source.target_muscles;
  if (source.synergist_muscles?.length) doc.synergistMuscles = source.synergist_muscles;
  if (source.lyfta_id) doc.lyftaId = source.lyfta_id;
  if (source.instructions?.length) doc.instructions = source.instructions;
  if (source.tips?.length) doc.tips = source.tips;
  if (source.overview) doc.overview = source.overview;
  if (source.legacy_image_url) doc.legacyImageUrl = source.legacy_image_url;
  if (source.legacy_video_url) doc.legacyVideoUrl = source.legacy_video_url;
  return doc;
}

/** Story 16-02 — optional fields the seed owns: one the source no longer has
 * is removed, so the document matches the catalog. */
const OPTIONAL_FIELDS = [
  'imageUrl',
  'videoUrl',
  'targetMuscles',
  'synergistMuscles',
  'lyftaId',
  'instructions',
  'tips',
  'overview',
  'legacyImageUrl',
  'legacyVideoUrl',
] as const;

/** Story 13-01 — what a re-seed must not overwrite: custom exercises
 * entirely, and each hand-edited field of a dataset exercise. */
interface Protection {
  customIds: Set<string>;
  editedFieldsById: Map<string, string[]>;
}

async function loadProtection(model: Model<ExerciseDocument>): Promise<Protection> {
  const docs = await model
    .find({ $or: [{ source: 'custom' }, { 'editedFields.0': { $exists: true } }] }, { source: 1, editedFields: 1 })
    .lean()
    .exec();
  const protection: Protection = { customIds: new Set(), editedFieldsById: new Map() };
  for (const doc of docs) {
    const id = String(doc._id);
    if (doc.source === 'custom') protection.customIds.add(id);
    else protection.editedFieldsById.set(id, doc.editedFields);
  }
  return protection;
}

/** Drops the hand-edited fields from the seed's `$set`. */
function withoutEditedFields(
  doc: ReturnType<typeof toExerciseDocument>,
  editedFields: string[] = [],
): Record<string, unknown> {
  const update: Record<string, unknown> = { ...doc };
  for (const field of editedFields) delete update[field];
  return update;
}

export interface SeedResult {
  total: number;
  upsertedCount: number;
  modifiedCount: number;
  matchedCount: number;
}

/** Takes an already-built Nest application context (real CLI run, or a
 * `TestingModule` in `seed-exercises.e2e-spec.ts`) so this logic is
 * exercised against a real `Model`, without owning the context's lifecycle
 * itself. */
export async function seedExercises(
  appContext: INestApplicationContext,
  sourceExercises: SourceExercise[] = loadSourceExercises(),
): Promise<SeedResult> {
  const model = appContext.get<Model<ExerciseDocument>>(getModelToken(Exercise.name));
  const { customIds, editedFieldsById } = await loadProtection(model);
  const now = new Date();

  const sources = sourceExercises.filter((source) => !customIds.has(source.id));
  const operations: AnyBulkWriteOperation<Exercise>[] = sources.map((source) => {
    const doc = toExerciseDocument(source);
    const editedFields = editedFieldsById.get(source.id) ?? [];
    const absent = OPTIONAL_FIELDS.filter((field) => !(field in doc) && !editedFields.includes(field));
    return {
      updateOne: {
        filter: { _id: doc._id },
        update: {
          $set: { ...withoutEditedFields(doc, editedFields), source: 'dataset' },
          ...(absent.length ? { $unset: Object.fromEntries(absent.map((field) => [field, ''])) } : {}),
          // Story 13-09 — the seed never unhides: `deletedAt` is only set on
          // insert here, and hiding an existing exercise is a separate step.
          $setOnInsert: { editedFields: [], deletedAt: source.hidden ? now : null },
        },
        upsert: true,
      },
    };
  });
  // Story 13-09 — hide what the source marks hidden, unless it's hidden
  // already (its date stays) or the admin has hidden/unhidden it since.
  // Story 16-02 — and record why, which marks the hide as the seed's own.
  const notAdminHidden = sources.filter((source) => !editedFieldsById.get(source.id)?.includes('hidden'));
  for (const source of notAdminHidden.filter((s) => s.hidden)) {
    const _id = new Types.ObjectId(source.id);
    const hiddenReason = source.hidden_reason || 'catalog';
    operations.push(
      { updateOne: { filter: { _id, deletedAt: null }, update: { $set: { deletedAt: now, hiddenReason } } } },
      { updateOne: { filter: { _id, deletedAt: { $ne: null }, hiddenReason: { $ne: hiddenReason } }, update: { $set: { hiddenReason } } } },
    );
  }
  // Story 16-02 — unhide only what the seed itself hid (it has a
  // `hiddenReason`) once the source stops marking it hidden; a hide from the
  // admin, or from before hides were tracked, stays.
  const toUnhide = notAdminHidden.filter((source) => !source.hidden).map((source) => new Types.ObjectId(source.id));
  if (toUnhide.length) {
    operations.push({
      updateMany: {
        filter: { _id: { $in: toUnhide }, deletedAt: { $ne: null }, hiddenReason: { $exists: true } },
        update: { $set: { deletedAt: null }, $unset: { hiddenReason: '' } },
      },
    });
  }

  const result = await model.bulkWrite(operations, { ordered: true });
  return {
    total: sourceExercises.length,
    upsertedCount: result.upsertedCount,
    modifiedCount: result.modifiedCount,
    matchedCount: result.matchedCount,
  };
}

async function main(): Promise<void> {
  const logger = new Logger('SeedExercises');
  const app = await NestFactory.createApplicationContext(AppModule);
  try {
    const result = await seedExercises(app);
    logger.log(
      `Seeded ${result.total} exercises — upserted: ${result.upsertedCount}, modified: ${result.modifiedCount}, matched: ${result.matchedCount}`,
    );
  } finally {
    await app.close();
  }
}

if (require.main === module) {
  main().catch((error: unknown) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  });
}
