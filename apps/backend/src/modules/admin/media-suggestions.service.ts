import { ConflictException, HttpException, Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { ApiPaginationMeta } from '@shared-types';
import { ExercisesRepository } from '../exercises/exercises.repository';
import { BatchApproveResult, ListMediaSuggestionsQueryDto, MediaSuggestionResponseDto } from './dto/media-suggestion.dto';
import { MediaSuggestionsRepository } from './media-suggestions.repository';
import { MediaUrlValidator } from './media-url.validator';
import { MediaSuggestionDocument } from './schemas/media-suggestion.schema';

const EXERCISE_FIELD = { image: 'imageUrl', video: 'videoUrl' } as const;

/**
 * Story 13-07 — the owner's review of imported media (13-06). Approving
 * re-checks the URL, writes it to the exercise like an admin edit (so it
 * joins `editedFields` and survives a re-seed), and won't silently replace
 * a value the exercise already has.
 */
@Injectable()
export class MediaSuggestionsService {
  constructor(
    private readonly suggestions: MediaSuggestionsRepository,
    private readonly exercises: ExercisesRepository,
    private readonly validator: MediaUrlValidator,
  ) {}

  async findMany(query: ListMediaSuggestionsQueryDto): Promise<{ items: MediaSuggestionResponseDto[]; pagination: ApiPaginationMeta }> {
    const { items, total } = await this.suggestions.findPage(query.status, query.page, query.limit);
    const exercises = await this.exercises.findByIdsIncludingHidden(items.map((s) => s.exerciseId));
    const byId = new Map(exercises.map((e) => [e._id.toString(), e]));
    return {
      items: items.map((s) => MediaSuggestionResponseDto.from(s, byId.get(s.exerciseId.toString()))),
      pagination: { totalItems: total, itemsPerPage: query.limit, totalPages: Math.ceil(total / query.limit), currentPage: query.page },
    };
  }

  async approve(id: string, replace = false): Promise<MediaSuggestionResponseDto> {
    const suggestion = await this.getPending(id);
    const exercise = await this.exercises.findByIdIncludingHidden(suggestion.exerciseId.toString());
    if (!exercise) throw new NotFoundException(`Exercise ${suggestion.exerciseId.toString()} not found`);

    const field = EXERCISE_FIELD[suggestion.field];
    const current = exercise[field];
    if (current && current !== suggestion.url && !replace) {
      throw new ConflictException({
        type: '/problems/media-field-filled',
        message: `${exercise.name} already has ${suggestion.field === 'image' ? 'an image' : 'a video'}: ${current}`,
      });
    }

    const check = await this.validator.check(suggestion.url, suggestion.field);
    if (!check.ok) {
      throw new UnprocessableEntityException({ message: 'The suggested URL failed the media check.', errors: [{ field, message: check.message }] });
    }

    await this.exercises.updateForAdmin(exercise._id.toString(), { set: { [field]: suggestion.url }, unset: [], editedFields: [field] });
    return this.decide(id, 'approved', exercise);
  }

  async reject(id: string): Promise<MediaSuggestionResponseDto> {
    await this.getPending(id);
    return this.decide(id, 'rejected');
  }

  /** "Approve all on this page" — never replaces a filled field; each item
   * reports its own outcome. */
  async approveBatch(ids: string[]): Promise<BatchApproveResult[]> {
    const results: BatchApproveResult[] = [];
    for (const id of ids) {
      try {
        await this.approve(id);
        results.push({ id, status: 'approved' });
      } catch (error) {
        const message = error instanceof HttpException ? MediaSuggestionsService.messageOf(error) : 'Unexpected error';
        results.push({ id, status: 'failed', message });
      }
    }
    return results;
  }

  private async getPending(id: string): Promise<MediaSuggestionDocument> {
    const suggestion = await this.suggestions.findById(id);
    if (!suggestion) throw new NotFoundException(`Media suggestion ${id} not found`);
    if (suggestion.status !== 'pending') throw new ConflictException(`Media suggestion ${id} was already ${suggestion.status}`);
    return suggestion;
  }

  private async decide(
    id: string,
    status: 'approved' | 'rejected',
    exercise?: Parameters<typeof MediaSuggestionResponseDto.from>[1],
  ): Promise<MediaSuggestionResponseDto> {
    const decided = await this.suggestions.decide(id, status);
    if (!decided) throw new ConflictException(`Media suggestion ${id} was already decided`);
    return MediaSuggestionResponseDto.from(decided, exercise);
  }

  private static messageOf(error: HttpException): string {
    const body = error.getResponse();
    if (typeof body === 'string') return body;
    const { message, errors } = body as { message?: string | string[]; errors?: { message: string }[] };
    if (errors?.length) return errors.map((e) => e.message).join('; ');
    return Array.isArray(message) ? message.join('; ') : (message ?? error.message);
  }
}
