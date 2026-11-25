import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsIn, IsOptional, IsString, MaxLength, MinLength, ValidateIf, ValidateNested } from 'class-validator';
import { FoodItemInputDto } from './calculate.dto';

/** Story 18-05 — `PUT /diet/days/:date/meals/:mealId/log`. */
export class LogMealDto {
  @IsIn(['as_planned', 'items'])
  kind!: 'as_planned' | 'items';

  @ValidateIf((o: LogMealDto) => o.kind === 'as_planned')
  @IsString()
  @MinLength(1)
  @MaxLength(40)
  optionLabel?: string;

  @ValidateIf((o: LogMealDto) => o.kind === 'items')
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => FoodItemInputDto)
  items?: FoodItemInputDto[];

  @IsOptional()
  @IsString()
  @MaxLength(500)
  rawText?: string;
}

/** Story 18-05 — `POST /diet/days/:date/extras`. */
export class AddExtraDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => FoodItemInputDto)
  items!: FoodItemInputDto[];

  @IsOptional()
  @IsString()
  @MaxLength(500)
  rawText?: string;
}
