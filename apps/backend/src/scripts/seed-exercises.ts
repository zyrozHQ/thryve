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
    relatedExercises: source.related_exercises,
    sortPriority: source.sortPriority,
    deletedAt: null,
  };
  if (source.image_url) doc.imageUrl = source.image_url;
  if (source.video_url) doc.videoUrl = source.video_url;
  if (source.target_muscles?.length) doc.targetMuscles = source.target_muscles;
  if (source.synergist_muscles?.length) doc.synergistMuscles = source.synergist_muscles;
  return doc;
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

  const operations: AnyBulkWriteOperation<Exercise>[] = sourceExercises.map((source) => {
    const doc = toExerciseDocument(source);
    return {
      updateOne: {
        filter: { _id: doc._id },
        update: { $set: doc },
        upsert: true,
      },
    };
  });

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
    // eslint-disable-next-line no-console
    console.error('Seed failed:', error);
    process.exitCode = 1;
  });
}
