import { Test, TestingModule } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/mongoose';
import { Connection, Types } from 'mongoose';
import { e2eMongoUri } from './support/e2e-mongo-uri';
import type { ImportSummary } from '../src/scripts/media-import';

// No real network calls: a URL containing "bad" fails the media check.
const checkMediaUrl = jest.fn(async (url: string, kind: 'image' | 'video') =>
  url.includes('bad')
    ? { ok: false, reason: 'wrong_type', message: kind === 'image' ? 'Not an image (got text/html)' : 'Not an MP4 video (got text/html)' }
    : { ok: true },
);

/**
 * Story 13-06 — `media-report` exports what's missing as a CSV; the owner
 * fills in URLs; `media-import` checks them and stores the valid ones as
 * pending suggestions for review (13-07). It never writes to exercises.
 */
describe('Missing-media report & URL import scripts (e2e)', () => {
  let moduleFixture: TestingModule;
  let connection: Connection;
  let buildMediaReport: (app: TestingModule) => Promise<string>;
  let importMediaSuggestions: (app: TestingModule, csv: string, options?: { dryRun?: boolean }) => Promise<ImportSummary>;
  let parseCsv: (text: string) => string[][];
  let toCsv: (rows: string[][]) => string;

  const ids = {
    complete: new Types.ObjectId(),
    noImage: new Types.ObjectId(),
    noVideo: new Types.ObjectId(),
    neither: new Types.ObjectId(),
    hiddenNeither: new Types.ObjectId(),
  };

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.MONGODB_URI = e2eMongoUri('thryve_test_media_scripts');

    const { AppModule } = await import('../src/app.module');
    const { MediaUrlValidator } = await import('../src/modules/admin/media-url.validator');
    ({ buildMediaReport } = await import('../src/scripts/media-report'));
    ({ importMediaSuggestions } = await import('../src/scripts/media-import'));
    ({ parseCsv, toCsv } = await import('../src/scripts/csv'));

    moduleFixture = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(MediaUrlValidator)
      .useValue({ check: checkMediaUrl })
      .compile();
    await moduleFixture.init();
    connection = moduleFixture.get<Connection>(getConnectionToken());
    await connection.asPromise();
  });

  afterAll(async () => {
    await moduleFixture.close();
  });

  beforeEach(async () => {
    const base = { exerciseType: 'weight_reps', relatedExercises: [], sortPriority: 0, source: 'dataset', editedFields: [] };
    await connection.collection('exercises').deleteMany({});
    await connection.collection('media_suggestions').deleteMany({});
    await connection.collection('exercises').insertMany([
      { ...base, _id: ids.complete, name: 'Complete', bodyParts: ['Chest'], equipments: ['Barbell'], imageUrl: 'https://x/c.png', videoUrl: 'https://x/c.mp4', deletedAt: null },
      { ...base, _id: ids.noImage, name: 'Curl, Hammer', bodyParts: ['Biceps', 'Forearms'], equipments: ['Dumbbell'], videoUrl: 'https://x/h.mp4', deletedAt: null },
      { ...base, _id: ids.noVideo, name: 'No Video Row', bodyParts: ['Back'], equipments: ['Cable'], imageUrl: 'https://x/r.png', deletedAt: null },
      { ...base, _id: ids.neither, name: 'Neither Squat', bodyParts: ['Thighs'], equipments: ['Body weight'], imageUrl: '', deletedAt: null },
      { ...base, _id: ids.hiddenNeither, name: 'Hidden Neither', bodyParts: ['Neck'], equipments: ['Band'], deletedAt: new Date() },
    ]);
    checkMediaUrl.mockClear();
  });

  const HEADER = ['id', 'name', 'bodyParts', 'equipments', 'missingImage', 'missingVideo', 'imageUrl', 'videoUrl'];

  /** The report, with some URL cells filled in, as the owner would. */
  async function filledReport(fill: Record<string, { imageUrl?: string; videoUrl?: string }>): Promise<string> {
    const rows = parseCsv(await buildMediaReport(moduleFixture));
    return toCsv(
      rows.map((row, i) => {
        if (i === 0) return row;
        const f = fill[row[0]] ?? {};
        return [...row.slice(0, 6), f.imageUrl ?? row[6], f.videoUrl ?? row[7]];
      }),
    );
  }

  const suggestions = () => connection.collection('media_suggestions').find({}, { projection: { _id: 0 } }).sort({ url: 1 }).toArray();

  describe('media-report', () => {
    it('lists every visible exercise missing an image or video, with blank URL columns (Criterion 1)', async () => {
      const rows = parseCsv(await buildMediaReport(moduleFixture));

      expect(rows[0]).toEqual(HEADER);
      expect(rows.slice(1)).toEqual([
        [ids.noImage.toString(), 'Curl, Hammer', 'Biceps; Forearms', 'Dumbbell', 'yes', '', '', ''],
        [ids.neither.toString(), 'Neither Squat', 'Thighs', 'Body weight', 'yes', 'yes', '', ''],
        [ids.noVideo.toString(), 'No Video Row', 'Back', 'Cable', '', 'yes', '', ''],
      ]);
    });
  });

  describe('media-import', () => {
    it('stores valid URLs as pending suggestions and never touches exercises (Criterion 2)', async () => {
      const before = await connection.collection('exercises').find().sort({ _id: 1 }).toArray();
      const csv = await filledReport({
        [ids.noImage.toString()]: { imageUrl: 'https://cdn.example.com/hammer.png' },
        [ids.neither.toString()]: { imageUrl: 'https://cdn.example.com/squat.png', videoUrl: 'https://cdn.example.com/squat.mp4' },
      });

      const summary = await importMediaSuggestions(moduleFixture, csv);

      expect(summary).toMatchObject({ checked: 3, stored: 3, duplicates: 0, invalid: [], skipped: [], dryRun: false });
      expect(await suggestions()).toEqual([
        expect.objectContaining({ exerciseId: ids.noImage, field: 'image', url: 'https://cdn.example.com/hammer.png', status: 'pending', source: 'csv-import', checkedAt: expect.any(Date) }),
        expect.objectContaining({ exerciseId: ids.neither, field: 'video', url: 'https://cdn.example.com/squat.mp4', status: 'pending' }),
        expect.objectContaining({ exerciseId: ids.neither, field: 'image', url: 'https://cdn.example.com/squat.png', status: 'pending' }),
      ]);
      expect(checkMediaUrl).toHaveBeenCalledWith('https://cdn.example.com/squat.mp4', 'video');
      expect(await connection.collection('exercises').find().sort({ _id: 1 }).toArray()).toEqual(before);
    });

    it('lists invalid URLs with the reason and stores none of them (Criterion 3)', async () => {
      const csv = await filledReport({
        [ids.noImage.toString()]: { imageUrl: 'https://example.com/bad.html' },
        [ids.noVideo.toString()]: { videoUrl: 'https://cdn.example.com/row.mp4' },
      });

      const summary = await importMediaSuggestions(moduleFixture, csv);

      expect(summary.stored).toBe(1);
      expect(summary.invalid).toEqual([
        { line: 2, exerciseId: ids.noImage.toString(), field: 'image', url: 'https://example.com/bad.html', reason: 'wrong_type', message: 'Not an image (got text/html)' },
      ]);
      expect((await suggestions()).map((s) => s.url)).toEqual(['https://cdn.example.com/row.mp4']);
    });

    it('validates and reports without writing anything on --dry-run (Criterion 4)', async () => {
      const csv = await filledReport({ [ids.noImage.toString()]: { imageUrl: 'https://cdn.example.com/hammer.png' } });

      const summary = await importMediaSuggestions(moduleFixture, csv, { dryRun: true });

      expect(summary).toMatchObject({ checked: 1, stored: 1, dryRun: true });
      expect(checkMediaUrl).toHaveBeenCalledTimes(1);
      expect(await suggestions()).toEqual([]);
    });

    it("doesn't create duplicates when the same file is imported twice (Criterion 5)", async () => {
      const csv = await filledReport({ [ids.noImage.toString()]: { imageUrl: 'https://cdn.example.com/hammer.png' } });

      await importMediaSuggestions(moduleFixture, csv);
      const second = await importMediaSuggestions(moduleFixture, csv);

      expect(second).toMatchObject({ stored: 0, duplicates: 1 });
      expect(await suggestions()).toHaveLength(1);
    });

    it('skips unknown ids and malformed rows, and carries on with the rest', async () => {
      const csv = toCsv([
        HEADER,
        [new Types.ObjectId().toString(), 'Ghost', '', '', 'yes', '', 'https://cdn.example.com/ghost.png', ''],
        ['not-an-id', 'Broken', '', '', 'yes', '', 'https://cdn.example.com/broken.png', ''],
        ['too', 'few', 'columns'],
        [ids.noVideo.toString(), 'No Video Row', 'Back', 'Cable', '', 'yes', '', 'https://cdn.example.com/row.mp4'],
      ]);

      const summary = await importMediaSuggestions(moduleFixture, csv);

      expect(summary.stored).toBe(1);
      expect(summary.skipped).toEqual([
        { line: 2, reason: 'Unknown exercise id' },
        { line: 3, reason: 'Unknown exercise id' },
        { line: 4, reason: 'Expected 8 columns, found 3' },
      ]);
    });

    it('rejects a file without the report’s header', async () => {
      await expect(importMediaSuggestions(moduleFixture, 'a,b\n1,2\n')).rejects.toThrow(/header/i);
    });
  });
});
