import { Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { ApiPaginationMeta, ApiValidationErrorDetail, MissingMediaCounts } from '@shared-types';
import { ExercisesRepository } from '../exercises/exercises.repository';
import { Exercise, ExerciseDocument } from '../exercises/schemas/exercise.schema';
import { AdminExerciseResponseDto } from './dto/admin-exercise-response.dto';
import { AdminExerciseFiltersQueryDto, AdminExerciseMatchDto, ListAdminExercisesQueryDto } from './dto/admin-exercises-query.dto';
import { CreateAdminExerciseDto } from './dto/create-admin-exercise.dto';
import { UpdateAdminExerciseDto } from './dto/update-admin-exercise.dto';
import { MediaKind, MediaUrlValidator } from './media-url.validator';

type EditableField = keyof UpdateAdminExerciseDto;

const MEDIA_FIELDS: Record<'imageUrl' | 'videoUrl', MediaKind> = { imageUrl: 'image', videoUrl: 'video' };

/** Fields that are left out of the document entirely when empty — the same
 * "genuinely absent" rule the seed follows (Story 02-01). */
const OPTIONAL_FIELDS = new Set<EditableField>([
  'imageUrl',
  'videoUrl',
  'targetMuscles',
  'synergistMuscles',
  'instructions',
  'tips',
  'overview',
]);

function isEmpty(value: unknown): boolean {
  return value === '' || (Array.isArray(value) && value.length === 0);
}

@Injectable()
export class AdminExercisesService {
  constructor(
    private readonly repository: ExercisesRepository,
    private readonly mediaUrlValidator: MediaUrlValidator,
  ) {}

  async findMany(
    query: ListAdminExercisesQueryDto,
  ): Promise<{ items: AdminExerciseResponseDto[]; pagination: ApiPaginationMeta }> {
    const { items, total } = await this.repository.findManyForAdmin(query);
    return {
      items: items.map(AdminExerciseResponseDto.fromDocument),
      pagination: {
        totalItems: total,
        itemsPerPage: query.limit,
        totalPages: Math.ceil(total / query.limit),
        currentPage: query.page,
      },
    };
  }

  async stats(query: AdminExerciseFiltersQueryDto): Promise<MissingMediaCounts> {
    return this.repository.countMissingMedia(query);
  }

  async findById(id: string): Promise<AdminExerciseResponseDto> {
    return AdminExerciseResponseDto.detail(await this.getDocument(id));
  }

  /**
   * Story 13-03 — saves only the fields whose value actually changed, after
   * checking any new media URL; each changed field joins `editedFields`.
   */
  async update(id: string, dto: UpdateAdminExerciseDto): Promise<AdminExerciseResponseDto> {
    const current = await this.getDocument(id);
    const changed = (Object.keys(dto) as EditableField[]).filter(
      (field) => dto[field] !== undefined && !AdminExercisesService.sameValue(dto[field], current[field]),
    );
    if (changed.length === 0) return AdminExerciseResponseDto.detail(current);

    await this.checkMediaUrls(dto, changed);

    const set: Partial<Exercise> = {};
    const unset: string[] = [];
    for (const field of changed) {
      const value = dto[field];
      if (OPTIONAL_FIELDS.has(field) && isEmpty(value)) unset.push(field);
      else Object.assign(set, { [field]: value });
    }

    const updated = await this.repository.updateForAdmin(id, { set, unset, editedFields: changed });
    if (!updated) throw new NotFoundException(`Exercise ${id} not found`);
    return AdminExerciseResponseDto.detail(updated);
  }

  /** Story 13-04 — a custom exercise; empty optional fields are left out. */
  async create(dto: CreateAdminExerciseDto): Promise<AdminExerciseResponseDto> {
    const fields = (Object.keys(dto) as EditableField[]).filter((field) => dto[field] !== undefined && !isEmpty(dto[field]));
    await this.checkMediaUrls(dto, fields);
    const data = Object.fromEntries(fields.map((field) => [field, dto[field]])) as Partial<Exercise>;
    return AdminExerciseResponseDto.fromDocument(
      await this.repository.createCustom({ equipments: [], ...data }),
    );
  }

  /** Story 13-04 — hide removes it from the app's Library, search, Related
   * Exercises and the Planner add flow; unhide restores it. */
  async setHidden(id: string, hidden: boolean): Promise<AdminExerciseResponseDto> {
    const updated = await this.repository.setHidden(id, hidden);
    if (!updated) throw new NotFoundException(`Exercise ${id} not found`);
    return AdminExerciseResponseDto.fromDocument(updated);
  }

  /** Story 13-08 — the same hide/unhide, for a page's worth at once. */
  async setHiddenMany(ids: string[], hidden: boolean): Promise<{ updated: number }> {
    return { updated: await this.repository.setHiddenMany(ids, hidden) };
  }

  /** Story 13-08 — "select all matching": every exercise the filters match. */
  async setHiddenMatching(filters: AdminExerciseMatchDto, hidden: boolean): Promise<{ updated: number }> {
    return { updated: await this.repository.setHiddenMatching(filters, hidden) };
  }

  private async checkMediaUrls(dto: UpdateAdminExerciseDto, changed: EditableField[]): Promise<void> {
    const toCheck = (Object.keys(MEDIA_FIELDS) as (keyof typeof MEDIA_FIELDS)[]).filter(
      (field) => changed.includes(field) && !isEmpty(dto[field]),
    );
    const results = await Promise.all(
      toCheck.map(async (field) => ({ field, result: await this.mediaUrlValidator.check(dto[field] as string, MEDIA_FIELDS[field]) })),
    );
    const errors: ApiValidationErrorDetail[] = results.flatMap(({ field, result }) =>
      result.ok ? [] : [{ field, message: result.message }],
    );
    if (errors.length) {
      throw new UnprocessableEntityException({ message: 'One or more media URLs failed the check.', errors });
    }
  }

  private async getDocument(id: string): Promise<ExerciseDocument> {
    const exercise = await this.repository.findByIdIncludingHidden(id);
    if (!exercise) throw new NotFoundException(`Exercise ${id} not found`);
    return exercise;
  }

  /** An absent optional field equals an empty value. */
  private static sameValue(next: unknown, current: unknown): boolean {
    const normalize = (value: unknown) => (value === undefined || value === null || isEmpty(value) ? null : value);
    return JSON.stringify(normalize(next)) === JSON.stringify(normalize(current));
  }
}
