import type { INestApplicationContext } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { getConnectionToken } from '@nestjs/mongoose';
import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import { Connection } from 'mongoose';
import { AppModule } from '../app.module';
import { loadSourceExercises } from './seed-exercises';

/**
 * Story 16-06 — read-only: does every stored exercise id still point at an
 * exercise? Run it before the production re-seed (`--catalog`: against
 * dataset/catalog.json, the ids the seed will write) and after (against the
 * database itself). Hidden exercises count as present — the Planner still
 * shows them.
 *
 *   pnpm run check:exercise-refs [-- --catalog]
 */

type Area = 'planner' | 'workoutSessions' | 'mediaSuggestions' | 'pinned';

export interface ExerciseRefReport {
  ok: boolean;
  checked: Record<Area, number>;
  missing: Record<Area, string[]>;
}

export interface CheckOptions {
  /** Ids to check against; default: every exercise in the database. Custom
   * exercises in the database always count, since the catalog never has them. */
  knownIds?: Set<string>;
  /** Ids pinned outside the database, e.g. in the recommend-exercise skill. */
  pinnedIds?: string[];
}

// scripts/ -> src/ -> backend/ -> apps/ -> repo root
const SKILL_DIR = join(__dirname, '../../../../.claude/skills/recommend-exercise');

export function loadPinnedIds(dir = SKILL_DIR): string[] {
  const files = [join(dir, 'profile.md')];
  try {
    files.push(...readdirSync(join(dir, 'plans')).map((name) => join(dir, 'plans', name)));
  } catch {
    // no plans yet
  }
  const ids = files.flatMap((file) => {
    try {
      return readFileSync(file, 'utf-8').match(/\b[0-9a-f]{24}\b/g) ?? [];
    } catch {
      return [];
    }
  });
  return [...new Set(ids)];
}

export async function checkExerciseRefs(appContext: INestApplicationContext, options: CheckOptions = {}): Promise<ExerciseRefReport> {
  const connection = appContext.get<Connection>(getConnectionToken());
  await connection.asPromise();
  const db = connection.db;
  if (!db) throw new Error('No database connection');

  const exercises = await db.collection('exercises').find({}, { projection: { _id: 1, source: 1 } }).toArray();
  const known = new Set(options.knownIds ?? exercises.map((e) => String(e._id)));
  for (const e of exercises) if (e.source === 'custom') known.add(String(e._id));

  const planner = (await db.collection('planner').find({}, { projection: { entries: 1 } }).toArray()).flatMap((day) =>
    ((day.entries ?? []) as { exerciseId: unknown }[]).map((entry) => String(entry.exerciseId)),
  );
  const workoutSessions = (await db.collection('workout_sessions').find({}, { projection: { doneExerciseIds: 1 } }).toArray()).flatMap(
    (session) => ((session.doneExerciseIds ?? []) as unknown[]).map(String),
  );
  const mediaSuggestions = (await db.collection('media_suggestions').find({}, { projection: { exerciseId: 1 } }).toArray()).map((s) =>
    String(s.exerciseId),
  );
  const refs: Record<Area, string[]> = { planner, workoutSessions, mediaSuggestions, pinned: options.pinnedIds ?? [] };

  const missing = Object.fromEntries(
    Object.entries(refs).map(([area, ids]) => [area, [...new Set(ids.filter((id) => !known.has(id)))]]),
  ) as Record<Area, string[]>;
  const checked = Object.fromEntries(Object.entries(refs).map(([area, ids]) => [area, ids.length])) as Record<Area, number>;
  return { ok: Object.values(missing).every((ids) => ids.length === 0), checked, missing };
}

async function main(): Promise<void> {
  const againstCatalog = process.argv.includes('--catalog');
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });
  try {
    const report = await checkExerciseRefs(app, {
      knownIds: againstCatalog ? new Set(loadSourceExercises().map((source) => source.id)) : undefined,
      pinnedIds: loadPinnedIds(),
    });
    console.log(`Checked against ${againstCatalog ? 'dataset/catalog.json' : 'the database'}:`);
    console.log(JSON.stringify(report, null, 2));
    if (!report.ok) process.exitCode = 1;
  } finally {
    await app.close();
  }
}

if (require.main === module) {
  main().catch((error: unknown) => {
    console.error('Check failed:', error);
    process.exitCode = 1;
  });
}
