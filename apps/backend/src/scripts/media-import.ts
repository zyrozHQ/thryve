import { Logger } from '@nestjs/common';
import type { INestApplicationContext } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { Types } from 'mongoose';
import { AppModule } from '../app.module';
import { MediaSuggestionsRepository } from '../modules/admin/media-suggestions.repository';
import { MediaUrlProblem, MediaUrlValidator } from '../modules/admin/media-url.validator';
import { MediaField } from '../modules/admin/schemas/media-suggestion.schema';
import { ExercisesRepository } from '../modules/exercises/exercises.repository';
import { parseCsv } from './csv';
import { MEDIA_REPORT_HEADER } from './media-report';

const CONCURRENCY = 5;

export interface ImportSummary {
  dryRun: boolean;
  /** URLs sent to the media check. */
  checked: number;
  /** New pending suggestions (or, on a dry run, how many would be). */
  stored: number;
  /** Already suggested before — not checked or stored again. */
  duplicates: number;
  invalid: { line: number; exerciseId: string; field: MediaField; url: string; reason: MediaUrlProblem; message: string }[];
  skipped: { line: number; reason: string }[];
}

interface Candidate {
  line: number;
  exerciseId: Types.ObjectId;
  field: MediaField;
  url: string;
}

/** Runs `task` over `items`, at most `limit` at a time. */
async function inBatches<T>(items: T[], limit: number, task: (item: T) => Promise<void>): Promise<void> {
  let next = 0;
  const worker = async () => {
    while (next < items.length) await task(items[next++]);
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
}

/**
 * Story 13-06 — reads a filled-in `media-report` CSV, checks each URL with
 * the same rules as the admin's edit form (13-03), and stores the valid ones
 * as pending suggestions for review (13-07). Never writes to exercises.
 */
export async function importMediaSuggestions(
  appContext: INestApplicationContext,
  csv: string,
  options: { dryRun?: boolean } = {},
): Promise<ImportSummary> {
  const exercises = appContext.get(ExercisesRepository);
  const suggestions = appContext.get(MediaSuggestionsRepository);
  const validator = appContext.get(MediaUrlValidator);
  const dryRun = options.dryRun ?? false;

  const [header, ...rows] = parseCsv(csv);
  if (!header || MEDIA_REPORT_HEADER.some((column, i) => header[i] !== column)) {
    throw new Error(`Not a media report: the header must be ${MEDIA_REPORT_HEADER.join(',')}`);
  }

  const summary: ImportSummary = { dryRun, checked: 0, stored: 0, duplicates: 0, invalid: [], skipped: [] };
  const candidates: Candidate[] = [];

  for (const [index, row] of rows.entries()) {
    const line = index + 2;
    if (row.length !== MEDIA_REPORT_HEADER.length) {
      summary.skipped.push({ line, reason: `Expected ${MEDIA_REPORT_HEADER.length} columns, found ${row.length}` });
      continue;
    }
    const imageUrl = row[6].trim();
    const videoUrl = row[7].trim();
    if (!imageUrl && !videoUrl) continue;

    const exercise = await exercises.findByIdIncludingHidden(row[0].trim());
    if (!exercise) {
      summary.skipped.push({ line, reason: 'Unknown exercise id' });
      continue;
    }
    if (imageUrl) candidates.push({ line, exerciseId: exercise._id, field: 'image', url: imageUrl });
    if (videoUrl) candidates.push({ line, exerciseId: exercise._id, field: 'video', url: videoUrl });
  }

  await inBatches(candidates, CONCURRENCY, async ({ line, exerciseId, field, url }) => {
    if (await suggestions.exists(exerciseId, field, url)) {
      summary.duplicates++;
      return;
    }
    summary.checked++;
    const result = await validator.check(url, field);
    if (!result.ok) {
      summary.invalid.push({ line, exerciseId: exerciseId.toString(), field, url, reason: result.reason, message: result.message });
      return;
    }
    if (dryRun || (await suggestions.addPending(exerciseId, field, url, new Date()))) summary.stored++;
    else summary.duplicates++;
  });

  summary.invalid.sort((a, b) => a.line - b.line);
  return summary;
}

async function main(): Promise<void> {
  const logger = new Logger('MediaImport');
  const fileArg = process.argv.find((arg) => arg.startsWith('--file='))?.slice('--file='.length);
  if (!fileArg) throw new Error('Usage: nx run backend:media-import --file=<filled media-report.csv> [--dry-run]');
  const dryRun = process.argv.includes('--dry-run');
  const csv = readFileSync(resolve(fileArg), 'utf-8');

  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
  try {
    const summary = await importMediaSuggestions(app, csv, { dryRun });
    logger.log(
      `${dryRun ? '[dry run] would store' : 'Stored'} ${summary.stored} pending suggestion(s); ` +
        `${summary.duplicates} already suggested; ${summary.invalid.length} invalid; ${summary.skipped.length} row(s) skipped.`,
    );
    for (const bad of summary.invalid) logger.warn(`line ${bad.line} ${bad.field} ${bad.url} — ${bad.reason}: ${bad.message}`);
    for (const skip of summary.skipped) logger.warn(`line ${skip.line} skipped — ${skip.reason}`);
  } finally {
    await app.close();
  }
}

if (require.main === module) {
  main().catch((error: unknown) => {
    console.error('Media import failed:', error);
    process.exitCode = 1;
  });
}
