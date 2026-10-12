import { Logger } from '@nestjs/common';
import type { INestApplicationContext } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { writeFileSync } from 'fs';
import { resolve } from 'path';
import { AppModule } from '../app.module';
import { ExercisesRepository } from '../modules/exercises/exercises.repository';
import { toCsv } from './csv';

export const MEDIA_REPORT_HEADER = ['id', 'name', 'bodyParts', 'equipments', 'missingImage', 'missingVideo', 'imageUrl', 'videoUrl'];

/**
 * Story 13-06 — a CSV of every visible exercise missing an image or a video,
 * with blank `imageUrl` / `videoUrl` columns for the owner to fill in and
 * feed to `media-import`. Lists are `; `-joined so they stay one cell.
 */
export async function buildMediaReport(appContext: INestApplicationContext): Promise<string> {
  const exercises = await appContext.get(ExercisesRepository).findAllMissingMedia();
  const rows = exercises.map((exercise) => [
    exercise._id.toString(),
    exercise.name,
    exercise.bodyParts.join('; '),
    exercise.equipments.join('; '),
    exercise.imageUrl ? '' : 'yes',
    exercise.videoUrl ? '' : 'yes',
    '',
    '',
  ]);
  return toCsv([MEDIA_REPORT_HEADER, ...rows]);
}

function argValue(name: string): string | undefined {
  const prefix = `--${name}=`;
  return process.argv.find((arg) => arg.startsWith(prefix))?.slice(prefix.length);
}

async function main(): Promise<void> {
  const logger = new Logger('MediaReport');
  const out = resolve(argValue('out') ?? 'media-report.csv');
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
  try {
    const csv = await buildMediaReport(app);
    writeFileSync(out, csv);
    logger.log(`Wrote ${csv.trimEnd().split('\n').length - 1} exercises missing media to ${out}`);
  } finally {
    await app.close();
  }
}

if (require.main === module) {
  main().catch((error: unknown) => {
    console.error('Media report failed:', error);
    process.exitCode = 1;
  });
}
