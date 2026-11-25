import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { AdminKeyGuard } from '../../core/auth/admin-key.guard';
import { AdminFoodsService } from './admin-foods.service';
import { DietPlansService } from './diet-plans.service';
import { AdminFoodsQueryDto, CreateFoodDto, UpdateFoodDto } from './dto/admin-food.dto';
import { FoodResponseDto } from './dto/food-response.dto';

/** Story 18-03 — the food table in the admin app. */
@UseGuards(AdminKeyGuard)
@Controller('admin/diet')
export class AdminFoodsController {
  constructor(
    private readonly foods: AdminFoodsService,
    private readonly plans: DietPlansService,
  ) {}

  @Get('foods')
  async list(@Query() query: AdminFoodsQueryDto): Promise<FoodResponseDto[]> {
    return this.foods.list(query.search, query.needsReview);
  }

  @Post('foods')
  async create(@Body() dto: CreateFoodDto): Promise<FoodResponseDto> {
    return this.foods.create(dto);
  }

  @Patch('foods/:id')
  async update(@Param('id') id: string, @Body() dto: UpdateFoodDto): Promise<FoodResponseDto> {
    return this.foods.update(id, dto);
  }

  /** Typed food names in meal logs that match no food — most frequent first. */
  @Get('unknown-foods')
  async unknownFoods(): Promise<{ name: string; count: number; lastDate: string }[]> {
    return this.plans.unknownFoods();
  }
}
