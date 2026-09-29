import { Matches } from 'class-validator';

/** Story 08-03 — `GET /workout-sessions/day/:date`. The format check here
 * rejects anything that isn't zero-padded `YYYY-MM-DD`; `parseDateString`
 * then rejects impossible dates (e.g. 2026-02-30). */
export class WorkoutDayParamDto {
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be YYYY-MM-DD' })
  date!: string;
}
