import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { DayOfWeek, HabitIcon, HabitRepeat, REMIND_BEFORE_MINUTES_OPTIONS } from '../schemas/habit.schema';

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

  @Matches(/^([01]\d|2[0-3]):([0-5]\d)$/, { message: 'timeOfDay must be in 24-hour HH:mm format' })
  timeOfDay!: string;

  @IsOptional()
  @IsBoolean()
  remindersEnabled? = false;

  @IsOptional()
  @IsIn(REMIND_BEFORE_MINUTES_OPTIONS)
  remindBeforeMinutes? = 10;
}
