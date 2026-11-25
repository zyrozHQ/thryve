import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsEnum, IsIn, IsInt, IsMongoId, IsNumber, IsOptional, IsPositive, Matches, ValidateNested } from 'class-validator';
import { DayOfWeek } from '../../habits/schemas/habit.schema';
import { CardioDto } from './update-planner-exercise.dto';

/** Story 17-01 — `:date` path param. The format check rejects anything that
 * isn't zero-padded `YYYY-MM-DD`; `parseDateString` then rejects impossible
 * dates (e.g. 2026-02-30). */
export class PlannerDateParamDto {
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be YYYY-MM-DD' })
  date!: string;
}

/** One exercise in a one-time plan — the same fields as a weekly Planner
 * entry. `weight` omitted means the "—" placeholder (`null`). */
export class DatedPlanExerciseDto {
  @IsMongoId()
  exerciseId!: string;

  @IsInt()
  @IsPositive()
  sets!: number;

  @IsInt()
  @IsPositive()
  reps!: number;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  weight?: number;

  /** Story 19-04 — a timed cardio entry. */
  @IsOptional()
  @ValidateNested()
  @Type(() => CardioDto)
  cardio?: CardioDto;
}

export const MAX_DATED_PLAN_EXERCISES = 30;

/** `PUT /planner/dates/:date` — the whole list, in display order. An empty
 * array is an explicit rest day. */
export class SetDatedPlanDto {
  @IsArray()
  @ArrayMaxSize(MAX_DATED_PLAN_EXERCISES)
  @ValidateNested({ each: true })
  @Type(() => DatedPlanExerciseDto)
  exercises!: DatedPlanExerciseDto[];
}

/** Story 17-02 — `POST /planner/dates/:date/move`. */
export class MoveDatedPlanDto {
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'to must be YYYY-MM-DD' })
  to!: string;
}

/** Story 17-04 — `POST /planner/dates/:date/make-recurring`. `replace`: the
 * weekday's plan becomes a copy of the date's list; `add`: appended,
 * skipping exercises the weekday already has. */
export class MakeRecurringDto {
  @IsEnum(DayOfWeek)
  day!: DayOfWeek;

  @IsIn(['replace', 'add'])
  mode!: 'replace' | 'add';
}

export class MakeRecurringResponseDto {
  day!: DayOfWeek;
  copied!: number;
  skipped!: number;

  static from(day: DayOfWeek, copied: number, skipped: number): MakeRecurringResponseDto {
    const dto = new MakeRecurringResponseDto();
    dto.day = day;
    dto.copied = copied;
    dto.skipped = skipped;
    return dto;
  }
}

/** Story 17-05 — `GET /planner/dates?from=&to=` (inclusive, ≤ 93 days). */
export class ListDatedPlansQueryDto {
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'from must be YYYY-MM-DD' })
  from!: string;

  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'to must be YYYY-MM-DD' })
  to!: string;
}

export const MAX_DATED_PLAN_RANGE_DAYS = 93;

/** Story 17-05 — one date in a range listing: the effective plan's summary. */
export class DatedPlanSummaryDto {
  date!: string;
  day!: DayOfWeek;
  isOneTime!: boolean;
  exerciseCount!: number;

  static from(date: string, day: DayOfWeek, isOneTime: boolean, exerciseCount: number): DatedPlanSummaryDto {
    const dto = new DatedPlanSummaryDto();
    dto.date = date;
    dto.day = day;
    dto.isOneTime = isOneTime;
    dto.exerciseCount = exerciseCount;
    return dto;
  }
}
