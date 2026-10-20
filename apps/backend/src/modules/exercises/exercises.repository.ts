import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
// Mongoose 9.x renamed `FilterQuery<T>` to `QueryFilter<T>`.
import { Model, QueryFilter, Types, UpdateQuery } from 'mongoose';
import { MissingMedia, MissingMediaCounts } from '@shared-types';
import { Exercise, ExerciseDocument } from './schemas/exercise.schema';

export interface FindExercisesOptions {
  bodyPart?: string;
  search?: string;
  page: number;
  limit: number;
}

/** Story 13-02 — the admin's browser filters. */
export interface AdminExerciseFilters {
  bodyPart?: string;
  equipment?: string;
  search?: string;
  includeHidden: boolean;
}

// `null` matches an absent field too; `''` covers an empty string.
const NO_IMAGE: QueryFilter<Exercise> = { imageUrl: { $in: [null, ''] } };
const NO_VIDEO: QueryFilter<Exercise> = { videoUrl: { $in: [null, ''] } };

export interface FindExercisesResult {
  items: ExerciseDocument[];
  total: number;
}

/** Escapes regex special characters in free-text search input — without
 * this, a search term like `.` or `(` would be interpreted as regex syntax
 * instead of a literal character. */
function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

@Injectable()
export class ExercisesRepository {
  constructor(@InjectModel(Exercise.name) private model: Model<ExerciseDocument>) {}

  async findMany({
    bodyPart,
    search,
    page,
    limit,
  }: FindExercisesOptions): Promise<FindExercisesResult> {
    const filter: QueryFilter<Exercise> = { deletedAt: null };
    if (bodyPart) filter.bodyParts = bodyPart;
    if (search) filter.name = { $regex: escapeRegExp(search), $options: 'i' };

    const [items, total] = await Promise.all([
      this.model
        .find(filter)
        .sort({ name: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .exec(),
      this.model.countDocuments(filter).exec(),
    ]);

    return { items, total };
  }

  /** Story 13-02 — like `findMany`, plus hidden exercises on request and the
   * Missing filter. Same name order as the Library. */
  async findManyForAdmin(
    filters: AdminExerciseFilters & { missing?: MissingMedia; page: number; limit: number },
  ): Promise<FindExercisesResult> {
    const filter = ExercisesRepository.adminMatchFilter(filters);

    const [items, total] = await Promise.all([
      this.model
        .find(filter)
        .sort({ name: 1 })
        .skip((filters.page - 1) * filters.limit)
        .limit(filters.limit)
        .exec(),
      this.model.countDocuments(filter).exec(),
    ]);
    return { items, total };
  }

  /** Story 13-06 — every visible exercise missing an image or a video, in
   * name order, for the media report. */
  async findAllMissingMedia(): Promise<ExerciseDocument[]> {
    return this.model
      .find({ deletedAt: null, $or: [NO_IMAGE, NO_VIDEO] })
      .sort({ name: 1 })
      .exec();
  }

  /** Story 13-02 — counts for each Missing option under the same filters the
   * list uses, so the two always agree. */
  async countMissingMedia(filters: AdminExerciseFilters): Promise<MissingMediaCounts> {
    const filter = ExercisesRepository.adminFilter(filters);
    const [total, missingImage, missingVideo, missingBoth] = await Promise.all([
      this.model.countDocuments(filter).exec(),
      this.model.countDocuments({ ...filter, ...NO_IMAGE }).exec(),
      this.model.countDocuments({ ...filter, ...NO_VIDEO }).exec(),
      this.model.countDocuments({ ...filter, ...NO_IMAGE, ...NO_VIDEO }).exec(),
    ]);
    return { total, missingImage, missingVideo, missingBoth };
  }

  /** Story 13-03/13-04 — one exercise, hidden ones included: for the admin,
   * and for a Planner entry that references an exercise hidden later. */
  async findByIdIncludingHidden(id: string): Promise<ExerciseDocument | null> {
    if (!Types.ObjectId.isValid(id)) return null;
    return this.model.findById(id).exec();
  }

  /** Story 13-03 — applies an admin edit and records the changed fields, so
   * a re-seed leaves them alone (Story 13-01). */
  async updateForAdmin(
    id: string,
    changes: { set: Partial<Exercise>; unset: string[]; editedFields: string[] },
  ): Promise<ExerciseDocument | null> {
    const update: UpdateQuery<Exercise> = {
      $addToSet: { editedFields: { $each: changes.editedFields } },
    };
    if (Object.keys(changes.set).length) update.$set = changes.set;
    if (changes.unset.length)
      update.$unset = Object.fromEntries(changes.unset.map((field) => [field, 1]));
    return this.model.findByIdAndUpdate(id, update, { returnDocument: 'after' }).exec();
  }

  /** The browser's filters plus its Missing option — exactly what the list shows. */
  private static adminMatchFilter(
    filters: AdminExerciseFilters & { missing?: MissingMedia },
  ): QueryFilter<Exercise> {
    const filter = ExercisesRepository.adminFilter(filters);
    if (filters.missing === 'image') Object.assign(filter, NO_IMAGE);
    if (filters.missing === 'video') Object.assign(filter, NO_VIDEO);
    if (filters.missing === 'both') Object.assign(filter, NO_IMAGE, NO_VIDEO);
    return filter;
  }

  private static adminFilter({
    bodyPart,
    equipment,
    search,
    includeHidden,
  }: AdminExerciseFilters): QueryFilter<Exercise> {
    const filter: QueryFilter<Exercise> = includeHidden ? {} : { deletedAt: null };
    if (bodyPart) filter.bodyParts = bodyPart;
    if (equipment) filter.equipments = equipment;
    if (search) filter.name = { $regex: escapeRegExp(search), $options: 'i' };
    return filter;
  }

  /** Returns `null` (never throws) for a malformed id — Mongoose would
   * otherwise throw a `CastError` trying to query with an invalid ObjectId
   * string, which the service would need to catch anyway; checking the
   * format up front keeps "unknown id" and "malformed id" the same 404 path. */
  async findById(id: string): Promise<ExerciseDocument | null> {
    if (!Types.ObjectId.isValid(id)) return null;
    return this.model.findOne({ _id: id, deletedAt: null }).exec();
  }

  async findByIds(ids: Types.ObjectId[]): Promise<ExerciseDocument[]> {
    if (ids.length === 0) return [];
    return this.model.find({ _id: { $in: ids }, deletedAt: null }).exec();
  }

  /** Story 13-04 — a hidden exercise already in a Planner day (or a logged
   * workout, which reads through the Planner) must still render there. */
  async findByIdsIncludingHidden(ids: Types.ObjectId[]): Promise<ExerciseDocument[]> {
    if (ids.length === 0) return [];
    return this.model.find({ _id: { $in: ids } }).exec();
  }

  /** Story 13-04 — an exercise the owner added in the admin. */
  async createCustom(data: Partial<Exercise>): Promise<ExerciseDocument> {
    const last = await this.model
      .findOne({}, { sortPriority: 1 })
      .sort({ sortPriority: -1 })
      .lean()
      .exec();
    return this.model.create({
      ...data,
      relatedExercises: [],
      sortPriority: (last?.sortPriority ?? 0) + 1,
      source: 'custom',
      editedFields: [],
      deletedAt: null,
    });
  }

  /** Story 13-04 — hide (soft delete) or unhide. */
  async setHidden(id: string, hidden: boolean): Promise<ExerciseDocument | null> {
    if (!Types.ObjectId.isValid(id)) return null;
    return (
      this.model
        // Story 13-09 — `hidden` in editedFields keeps a re-seed from undoing it.
        .findByIdAndUpdate(
          id,
          {
            deletedAt: hidden ? new Date() : null,
            $unset: { hiddenReason: '' },
            $addToSet: { editedFields: 'hidden' },
          },
          { returnDocument: 'after' },
        )
        .exec()
    );
  }

  /** Story 13-08 — bulk hide or unhide; returns how many actually changed.
   * Already-hidden ones keep their original `deletedAt`. */
  async setHiddenMany(ids: string[], hidden: boolean): Promise<number> {
    const result = await this.model
      .updateMany(
        { _id: { $in: ids }, deletedAt: hidden ? null : { $ne: null } },
        {
          deletedAt: hidden ? new Date() : null,
          $unset: { hiddenReason: '' },
          $addToSet: { editedFields: 'hidden' },
        },
      )
      .exec();
    return result.modifiedCount;
  }

  /** Story 13-08 — hide or unhide every exercise the admin's filters match,
   * on every page; returns how many actually changed. */
  async setHiddenMatching(
    filters: AdminExerciseFilters & { missing?: MissingMedia },
    hidden: boolean,
  ): Promise<number> {
    const filter = ExercisesRepository.adminMatchFilter(filters);
    // An exercise already in the target state keeps its original `deletedAt`.
    const result = await this.model
      .updateMany(
        { $and: [filter, { deletedAt: hidden ? null : { $ne: null } }] },
        {
          deletedAt: hidden ? new Date() : null,
          $unset: { hiddenReason: '' },
          $addToSet: { editedFields: 'hidden' },
        },
      )
      .exec();
    return result.modifiedCount;
  }
}
