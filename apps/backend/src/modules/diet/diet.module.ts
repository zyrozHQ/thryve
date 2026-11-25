import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AdminDietPlansController, DietPlansController } from './diet-plans.controller';
import { DietPlansRepository } from './diet-plans.repository';
import { DietPlansService } from './diet-plans.service';
import { FoodsController } from './foods.controller';
import { FoodsRepository } from './foods.repository';
import { FoodsService } from './foods.service';
import { DietPlan, DietPlanSchema, DietRules, DietRulesSchema } from './schemas/diet-plan.schema';
import { Food, FoodSchema } from './schemas/food.schema';

/** Epic 18 — diet plan and food logging. */
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Food.name, schema: FoodSchema },
      { name: DietPlan.name, schema: DietPlanSchema },
      { name: DietRules.name, schema: DietRulesSchema },
    ]),
  ],
  controllers: [FoodsController, DietPlansController, AdminDietPlansController],
  providers: [FoodsService, FoodsRepository, DietPlansService, DietPlansRepository],
  exports: [FoodsService, FoodsRepository, DietPlansService],
})
export class DietModule {}
