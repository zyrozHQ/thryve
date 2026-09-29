import { IsOptional, Matches } from 'class-validator';

/** Story 11-02 — optional inclusive lower bound for the Dashboard trend.
 * The format check rejects anything but zero-padded `YYYY-MM-DD`;
 * `parseDateString` then rejects impossible dates (e.g. 2026-02-30). */
export class ListWeightLogsQueryDto {
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'from must be YYYY-MM-DD' })
  from?: string;
}
