import { IsString } from 'class-validator';

/**
 * `from`/`to` come from the client's own already-rendered week strip
 * (`WorkoutView.currentWeekDates`) rather than this endpoint recomputing
 * "the current week" itself — the iOS week definition is locale-dependent
 * (`Calendar.current`'s first weekday), and having two independent
 * definitions of "this week" risks a subtle server/client mismatch that
 * asking the client for its own exact dates avoids entirely.
 */
export class WeekSummaryQueryDto {
  @IsString()
  from!: string;

  @IsString()
  to!: string;
}
