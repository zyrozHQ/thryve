import { Body, Controller, Get, Put, Query } from '@nestjs/common';
import { ListWeightLogsQueryDto } from './dto/list-weight-logs-query.dto';
import { LogWeightDto } from './dto/log-weight.dto';
import { WeightLogResponseDto } from './dto/weight-log-response.dto';
import { WeightLogsService } from './weight-logs.service';

/** Story 11-01 — the daily weight log. */
@Controller('weight-logs')
export class WeightLogsController {
  constructor(private readonly service: WeightLogsService) {}

  @Get()
  async findAll(@Query() query: ListWeightLogsQueryDto): Promise<WeightLogResponseDto[]> {
    return this.service.findAll(query.from);
  }

  // The only write: today's entry, created or updated in place (PUT is
  // idempotent). There is deliberately no route that takes a date.
  @Put('today')
  async logToday(@Body() dto: LogWeightDto): Promise<WeightLogResponseDto> {
    return this.service.logToday(dto.weightKg, dto.waistCm);
  }
}
