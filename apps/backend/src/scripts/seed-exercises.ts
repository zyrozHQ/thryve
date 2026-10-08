import { Logger } from '@nestjs/common';
import type { INestApplicationContext } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { getModelToken } from '@nestjs/mongoose';
import { readFileSync } from 'fs';
import { join } from 'path';
import { AnyBulkWriteOperation, Model, Types } from 'mongoose';
import { AppModule } from '../app.module';
import { Exercise, ExerciseDocument } from '../modules/exercises/schemas/exercise.schema';

/** Shape of one record in `dataset/massaged_excersise.json` — snake_case,
 * exactly as authored by the dataset source. */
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
}

interface SourceDataset {
  exercises: SourceExercise[];
  count: number;
}

// scripts/ -> src/ -> backend/ -> apps/ -> repo root -> dataset/
const DATASET_PATH = join(__dirname, '../../../../dataset/massaged_excersise.json');

export function loadSourceExercises(): SourceExercise[] {
  const raw = readFileSync(DATASET_PATH, 'utf-8');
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
    deletedAt: null,
  };
  if (source.image_url) doc.imageUrl = source.image_url;
  if (source.video_url) doc.videoUrl = source.video_url;
  if (source.target_muscles?.length) doc.targetMuscles = source.target_muscles;
  if (source.synergist_muscles?.length) doc.synergistMuscles = source.synergist_muscles;
  return doc;
}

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
export async function seedExercises(appContext: INestApplicationContext): Promise<SeedResult> {
  const model = appContext.get<Model<ExerciseDocument>>(getModelToken(Exercise.name));
  const sourceExercises = loadSourceExercises();
  const { customIds, editedFieldsById } = await loadProtection(model);

  const operations: AnyBulkWriteOperation<Exercise>[] = sourceExercises
    .map((source) => toExerciseDocument(source))
    .filter((doc) => !customIds.has(String(doc._id)))
    .map((doc) => ({
      updateOne: {
        filter: { _id: doc._id },
        update: {
          $set: { ...withoutEditedFields(doc, editedFieldsById.get(String(doc._id))), source: 'dataset' },
          $setOnInsert: { editedFields: [] },
        },
        upsert: true,
      },
    }));

  const result = await model.bulkWrite(operations);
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
