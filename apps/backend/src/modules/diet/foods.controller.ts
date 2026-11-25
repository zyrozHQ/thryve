import { Body, Controller, Get, HttpCode, Post, Query } from '@nestjs/common';
import { CalculateDto } from './dto/calculate.dto';
import { CalculateResult, FoodResponseDto } from './dto/food-response.dto';
import { ListFoodsQueryDto } from './dto/list-foods-query.dto';
import { FoodsService } from './foods.service';

/** Story 18-01 — the food table (read) and meal maths. */
@Controller('diet')
export class FoodsController {
  constructor(private readonly service: FoodsService) {}

  @Get('foods')
  async search(@Query() query: ListFoodsQueryDto): Promise<FoodResponseDto[]> {
    return this.service.search(query.search, query.limit);
  }

  // A calculation, not a create — 200, nothing is stored.
  @Post('calculate')
  @HttpCode(200)
  async calculate(@Body() dto: CalculateDto): Promise<CalculateResult> {
    return this.service.calculate(dto.items);
  }
}
