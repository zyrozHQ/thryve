import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsMongoId,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

/** Story 18-02 — one way to eat a meal ("Vegetarian: 2 pesarattu, curd"). */
export class MealOptionDto {
  @IsString()
  @MinLength(1)
  @MaxLength(40)
  label!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(300)
  description!: string;

  @IsNumber()
  @Min(0)
  @Max(5000)
  kcal!: number;

  @IsNumber()
  @Min(0)
  @Max(500)
  protein!: number;

  @IsNumber()
  @Min(0)
  @Max(1000)
  carbs!: number;

  @IsNumber()
  @Min(0)
  @Max(500)
  fat!: number;
}

export class PlanMealDto {
  /** Kept when given, so a re-saved meal keeps the id its logs point at. */
  @IsOptional()
  @IsMongoId()
  id?: string;

  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { message: 'time must be HH:mm' })
  time!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(40)
  name!: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(4)
  @ValidateNested({ each: true })
  @Type(() => MealOptionDto)
  options!: MealOptionDto[];

  @IsOptional()
  @IsString()
  @MaxLength(200)
  prepNote?: string | null;
}

export class SetDietPlanDto {
  @IsArray()
  @ArrayMaxSize(12)
  @ValidateNested({ each: true })
  @Type(() => PlanMealDto)
  meals!: PlanMealDto[];
}

export class SetDietRulesDto {
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MinLength(1, { each: true })
  @MaxLength(200, { each: true })
  rules!: string[];
}

export class DietRangeQueryDto {
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'from must be YYYY-MM-DD' })
  from!: string;

  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'to must be YYYY-MM-DD' })
  to!: string;
}
