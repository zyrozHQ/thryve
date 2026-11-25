import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsNumber, IsOptional, IsPositive, IsString, Max, MaxLength, MinLength, ValidateNested } from 'class-validator';

/** Story 18-01 — one typed food, as the iPhone's on-device model reads it
 * from a sentence ("2 dosa" → `{ food: 'dosa', amount: 2 }`). */
export class FoodItemInputDto {
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  food!: string;

  @IsNumber()
  @IsPositive()
  @Max(10000)
  amount!: number;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  unit?: string;
}

export class CalculateDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => FoodItemInputDto)
  items!: FoodItemInputDto[];
}
