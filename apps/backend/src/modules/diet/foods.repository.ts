import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, QueryFilter } from 'mongoose';
import { Food, FoodDocument } from './schemas/food.schema';

@Injectable()
export class FoodsRepository {
  constructor(@InjectModel(Food.name) private model: Model<FoodDocument>) {}

  /** Visible foods whose name or alias contains `search` (case-insensitive),
   * alphabetical. */
  async search(search: string | undefined, limit: number, extra: QueryFilter<Food> = {}): Promise<FoodDocument[]> {
    const filter: QueryFilter<Food> = { deletedAt: null, ...extra };
    if (search?.trim()) {
      const pattern = new RegExp(escapeRegExp(search.trim()), 'i');
      filter.$or = [{ name: pattern }, { aliases: pattern }];
    }
    return this.model.find(filter).sort({ name: 1 }).limit(limit).exec();
  }

  /** Visible foods with any of these match keys. */
  async findByMatchKeys(keys: string[]): Promise<FoodDocument[]> {
    if (keys.length === 0) return [];
    return this.model.find({ deletedAt: null, matchKeys: { $in: keys } }).exec();
  }
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
