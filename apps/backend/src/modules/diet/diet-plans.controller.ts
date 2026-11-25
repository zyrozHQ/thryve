import { Body, Controller, Delete, Get, HttpCode, Param, ParseEnumPipe, Post, Put, Query, UseGuards } from '@nestjs/common';
import { AdminKeyGuard } from '../../core/auth/admin-key.guard';
import { DayOfWeek } from '../habits/schemas/habit.schema';
import { DietPlansService } from './diet-plans.service';
import { DietRangeQueryDto, SetDietPlanDto, SetDietRulesDto } from './dto/diet-plan.dto';
import { DietDaySummaryView, DietDayView, DietPlanView } from './dto/diet-day-response.dto';
import { AddExtraDto, LogMealDto } from './dto/meal-log.dto';

/** Story 18-02 — the diet plan as the iPhone reads it. */
@Controller('diet')
export class DietPlansController {
  constructor(private readonly service: DietPlansService) {}

  @Get('days')
  async range(@Query() query: DietRangeQueryDto): Promise<DietDaySummaryView[]> {
    return this.service.getRange(query.from, query.to);
  }

  @Get('days/:date')
  async day(@Param('date') date: string): Promise<DietDayView> {
    return this.service.getDay(date);
  }

  @Get('rules')
  async rules(): Promise<{ rules: string[] }> {
    return this.service.getRules();
  }

  // Story 18-05 — logging, today only (409 otherwise). Each returns the whole day.
  @Put('days/:date/meals/:mealId/log')
  async logMeal(@Param('date') date: string, @Param('mealId') mealId: string, @Body() dto: LogMealDto): Promise<DietDayView> {
    return this.service.logMeal(date, mealId, dto);
  }

  @Delete('days/:date/meals/:mealId/log')
  async clearMealLog(@Param('date') date: string, @Param('mealId') mealId: string): Promise<DietDayView> {
    return this.service.clearMealLog(date, mealId);
  }

  @Post('days/:date/extras')
  async addExtra(@Param('date') date: string, @Body() dto: AddExtraDto): Promise<DietDayView> {
    return this.service.addExtra(date, dto);
  }

  @Delete('days/:date/extras/:id')
  async deleteExtra(@Param('date') date: string, @Param('id') id: string): Promise<DietDayView> {
    return this.service.deleteExtra(date, id);
  }
}

/** Story 18-02 — writes, admin key only (the admin app and the coach skill). */
@UseGuards(AdminKeyGuard)
@Controller('admin/diet')
export class AdminDietPlansController {
  constructor(private readonly service: DietPlansService) {}

  @Get('plans')
  async plans(): Promise<{ default: DietPlanView | null; weekdays: DietPlanView[]; dates: DietPlanView[] }> {
    return this.service.listPlans();
  }

  @Put('default')
  async setDefault(@Body() dto: SetDietPlanDto): Promise<DietPlanView> {
    return this.service.setDefault(dto.meals);
  }

  @Put('weekdays/:day')
  async setWeekday(@Param('day', new ParseEnumPipe(DayOfWeek)) day: DayOfWeek, @Body() dto: SetDietPlanDto): Promise<DietPlanView> {
    return this.service.setWeekday(day, dto.meals);
  }

  @Delete('weekdays/:day')
  @HttpCode(204)
  async deleteWeekday(@Param('day', new ParseEnumPipe(DayOfWeek)) day: DayOfWeek): Promise<void> {
    await this.service.deleteWeekday(day);
  }

  @Put('dates/:date')
  async setDate(@Param('date') date: string, @Body() dto: SetDietPlanDto): Promise<DietPlanView> {
    return this.service.setDate(date, dto.meals);
  }

  @Delete('dates/:date')
  @HttpCode(204)
  async deleteDate(@Param('date') date: string): Promise<void> {
    await this.service.deleteDate(date);
  }

  @Put('rules')
  async setRules(@Body() dto: SetDietRulesDto): Promise<{ rules: string[] }> {
    return this.service.setRules(dto.rules);
  }
}
