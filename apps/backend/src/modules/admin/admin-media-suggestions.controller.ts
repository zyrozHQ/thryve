import { Body, Controller, Get, HttpCode, Param, Post, Query, UseGuards } from '@nestjs/common';
import { AdminKeyGuard } from '../../core/auth/admin-key.guard';
import { PaginatedResponse } from '../../core/interceptors/paginated-response';
import {
  ApproveMediaSuggestionDto,
  ApproveMediaSuggestionsBatchDto,
  BatchApproveResult,
  ListMediaSuggestionsQueryDto,
  MediaSuggestionResponseDto,
} from './dto/media-suggestion.dto';
import { MediaSuggestionsService } from './media-suggestions.service';

// Story 13-07 — reviewing media suggestions imported by `media-import`.
@UseGuards(AdminKeyGuard)
@Controller('admin/media-suggestions')
export class AdminMediaSuggestionsController {
  constructor(private readonly service: MediaSuggestionsService) {}

  @Get()
  async findMany(@Query() query: ListMediaSuggestionsQueryDto): Promise<PaginatedResponse<MediaSuggestionResponseDto>> {
    const { items, pagination } = await this.service.findMany(query);
    return new PaginatedResponse(items, pagination);
  }

  // Declared before `:id/...` for readability; the segment counts differ anyway.
  @Post('approve-batch')
  @HttpCode(200)
  async approveBatch(@Body() dto: ApproveMediaSuggestionsBatchDto): Promise<BatchApproveResult[]> {
    return this.service.approveBatch(dto.ids);
  }

  @Post(':id/approve')
  @HttpCode(200)
  async approve(@Param('id') id: string, @Body() dto: ApproveMediaSuggestionDto): Promise<MediaSuggestionResponseDto> {
    return this.service.approve(id, dto.replace);
  }

  @Post(':id/reject')
  @HttpCode(200)
  async reject(@Param('id') id: string): Promise<MediaSuggestionResponseDto> {
    return this.service.reject(id);
  }
}
