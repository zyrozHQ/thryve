import { Matches } from 'class-validator';

export class GetDueHabitsQueryDto {
  // Plain "YYYY-MM-DD" — not `@IsDateString()`, which also accepts full ISO
  // datetimes/timezone offsets we don't want here. The service parses this
  // into a local calendar date itself (see `HabitsService.findDue`'s
  // comment on why `new Date('YYYY-MM-DD')`'s UTC parsing is the wrong tool).
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be in YYYY-MM-DD format' })
  date!: string;
}
