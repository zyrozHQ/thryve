import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { AdminKeyGuard } from '../../core/auth/admin-key.guard';
import { GoalView, SetGoalDto } from './dto/goal.dto';
import { GoalsService } from './goals.service';

/** Story 19-03 — the goal as the iPhone reads it (null when none). */
@Controller('goal')
export class GoalController {
  constructor(private readonly service: GoalsService) {}

  @Get()
  async get(): Promise<GoalView | null> {
    return this.service.get();
  }
}

/** Story 19-03 — set from the admin app or the coach skill. */
@UseGuards(AdminKeyGuard)
@Controller('admin/goal')
export class AdminGoalController {
  constructor(private readonly service: GoalsService) {}

  @Put()
  async set(@Body() dto: SetGoalDto): Promise<GoalView> {
    return this.service.set(dto);
  }
}
