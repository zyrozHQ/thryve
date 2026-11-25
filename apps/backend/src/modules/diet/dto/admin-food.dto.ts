import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class NutrientsDto {
  @IsNumber() @Min(0) @Max(1000) kcal!: number;
  @IsNumber() @Min(0) @Max(100) protein!: number;
  @IsNumber() @Min(0) @Max(100) carbs!: number;
  @IsNumber() @Min(0) @Max(100) fat!: number;
  @IsOptional() @IsNumber() @Min(0) @Max(100) fibre?: number;
}

export class ServingDto {
  @IsString()
  @MinLength(1)
  @MaxLength(30)
  unit!: string;

  @IsNumber()
  @Min(1)
  @Max(2000)
  grams!: number;
}

/** Story 18-03 — `POST /admin/diet/foods` (always `source: custom`). */
export class CreateFoodDto {
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  name!: string;

  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(80, { each: true })
  aliases: string[] = [];

  @ValidateNested()
  @Type(() => NutrientsDto)
  per100g!: NutrientsDto;

  @IsArray()
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => ServingDto)
  servings: ServingDto[] = [];

  @IsOptional()
  @IsString()
  defaultServing?: string | null;
}

/** Story 18-03 — `PATCH /admin/diet/foods/:id`: any subset. */
export class UpdateFoodDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  name?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(80, { each: true })
  aliases?: string[];

  @IsOptional()
  @ValidateNested()
  @Type(() => NutrientsDto)
  per100g?: NutrientsDto;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => ServingDto)
  servings?: ServingDto[];

  @IsOptional()
  @IsString()
  defaultServing?: string | null;

  @IsOptional()
  @IsBoolean()
  needsReview?: boolean;
}

export class AdminFoodsQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  needsReview?: boolean;
}
