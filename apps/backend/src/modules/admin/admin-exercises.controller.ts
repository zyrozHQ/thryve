import { Body, Controller, Get, HttpCode, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { AdminKeyGuard } from '../../core/auth/admin-key.guard';
import { PaginatedResponse } from '../../core/interceptors/paginated-response';
import { MissingMediaCounts } from '@shared-types';
import { AdminExercisesService } from './admin-exercises.service';
import { AdminExerciseResponseDto } from './dto/admin-exercise-response.dto';
import {
  AdminExerciseFiltersQueryDto,
  AdminExerciseMatchDto,
  ExerciseIdsBatchDto,
  ListAdminExercisesQueryDto,
} from './dto/admin-exercises-query.dto';
import { CreateAdminExerciseDto } from './dto/create-admin-exercise.dto';
import { UpdateAdminExerciseDto } from './dto/update-admin-exercise.dto';

// Story 13-02 — the admin's exercise browser.
@UseGuards(AdminKeyGuard)
@Controller('admin/exercises')
export class AdminExercisesController {
  constructor(private readonly service: AdminExercisesService) {}

  @Get()
  async findMany(@Query() query: ListAdminExercisesQueryDto): Promise<PaginatedResponse<AdminExerciseResponseDto>> {
    const { items, pagination } = await this.service.findMany(query);
    return new PaginatedResponse(items, pagination);
  }

  @Get('stats')
  async stats(@Query() query: AdminExerciseFiltersQueryDto): Promise<MissingMediaCounts> {
    return this.service.stats(query);
  }

  // Story 13-03 — declared after `stats` so that path isn't read as an id.
  @Get(':id')
  async findOne(@Param('id') id: string): Promise<AdminExerciseResponseDto> {
    return this.service.findById(id);
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() dto: UpdateAdminExerciseDto): Promise<AdminExerciseResponseDto> {
    return this.service.update(id, dto);
  }

  // Story 13-04 — custom exercises and hide/unhide.
  @Post()
  @HttpCode(201)
  async create(@Body() dto: CreateAdminExerciseDto): Promise<AdminExerciseResponseDto> {
    return this.service.create(dto);
  }

  // Story 13-08 — bulk hide/unhide.
  @Post('hide-batch')
  @HttpCode(200)
  async hideBatch(@Body() dto: ExerciseIdsBatchDto): Promise<{ updated: number }> {
    return this.service.setHiddenMany(dto.ids, true);
  }

  @Post('unhide-batch')
  @HttpCode(200)
  async unhideBatch(@Body() dto: ExerciseIdsBatchDto): Promise<{ updated: number }> {
    return this.service.setHiddenMany(dto.ids, false);
  }

  @Post('hide-matching')
  @HttpCode(200)
  async hideMatching(@Body() dto: AdminExerciseMatchDto): Promise<{ updated: number }> {
    return this.service.setHiddenMatching(dto, true);
  }

  @Post('unhide-matching')
  @HttpCode(200)
  async unhideMatching(@Body() dto: AdminExerciseMatchDto): Promise<{ updated: number }> {
    return this.service.setHiddenMatching(dto, false);
  }

  @Post(':id/hide')
  @HttpCode(200)
  async hide(@Param('id') id: string): Promise<AdminExerciseResponseDto> {
    return this.service.setHidden(id, true);
  }

  @Post(':id/unhide')
  @HttpCode(200)
  async unhide(@Param('id') id: string): Promise<AdminExerciseResponseDto> {
    return this.service.setHidden(id, false);
  }
}
