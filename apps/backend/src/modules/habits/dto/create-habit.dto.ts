import { PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { DayOfWeek, HabitGroup, HabitIcon, HabitRepeat, REMIND_BEFORE_MINUTES_OPTIONS } from '../schemas/habit.schema';

/** Story 19-06 — tick from Apple Health steps once `target` is reached. */
export class HealthLinkDto {
  @IsIn(['steps'])
  metric!: 'steps';

  @IsInt()
  @Min(100)
  @Max(100000)
  target!: number;
}

export class CreateHabitDto {
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name!: string;

  @IsEnum(HabitIcon)
  icon!: HabitIcon;

  @IsEnum(HabitRepeat)
  repeat!: HabitRepeat;

  // Required (≥1 day) only when repeat is Specific Days — spec step 07's
  // edge case: "not a valid save state" otherwise. Ignored entirely (never
  // validated, never persisted) for a Daily habit — see the service's
  // `create()` for where that stray value actually gets dropped.
  @ValidateIf((dto: CreateHabitDto) => dto.repeat === HabitRepeat.SpecificDays)
  @IsArray()
  @ArrayMinSize(1)
  @IsEnum(DayOfWeek, { each: true })
  selectedDays?: DayOfWeek[];

  // Story 17-03 — required (format only here; past/impossible dates are
  // rejected by the service) when repeat is One time. Ignored otherwise.
  @ValidateIf((dto: CreateHabitDto) => dto.repeat === HabitRepeat.Once)
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be YYYY-MM-DD' })
  date?: string;

  @Matches(/^([01]\d|2[0-3]):([0-5]\d)$/, { message: 'timeOfDay must be in 24-hour HH:mm format' })
  timeOfDay!: string;

  @IsOptional()
  @IsBoolean()
  remindersEnabled? = false;

  @IsOptional()
  @IsIn(REMIND_BEFORE_MINUTES_OPTIONS)
  remindBeforeMinutes? = 10;

  /** Story 19-01 — "" or null clears it. */
  @IsOptional()
  @IsString()
  @MaxLength(60)
  note?: string | null;

  @IsOptional()
  @IsEnum(HabitGroup)
  group?: HabitGroup;

  /** Story 19-06 — `null` removes the link. */
  @IsOptional()
  @ValidateNested()
  @Type(() => HealthLinkDto)
  healthLink?: HealthLinkDto | null;
}

/**
 * `PartialType` makes every field optional for `PATCH /habits/:id` — but
 * note `selectedDays`'s `@ValidateIf` still only fires when `repeat` is
 * present AND `specificDays` in the *same request body*. Our own iOS
 * client always resends the full current form state on save (never a
 * sparse patch), so this holds in practice; a genuinely partial PATCH that
 * changes `selectedDays` alone without resending `repeat` would bypass the
 * ≥1-day validation. Acceptable for this single-user app with one client.
 */
export class UpdateHabitDto extends PartialType(CreateHabitDto) {}
