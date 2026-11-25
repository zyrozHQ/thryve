import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CreateFoodDto, UpdateFoodDto } from './dto/admin-food.dto';
import { FoodResponseDto } from './dto/food-response.dto';
import { matchKeysFor } from './food-seed';
import { Food, FoodDocument } from './schemas/food.schema';

/** Fields a re-seed would otherwise overwrite — editing one records it. */
const SEEDED_FIELDS = ['aliases', 'per100g', 'servings', 'defaultServing', 'needsReview'] as const;

/** Story 18-03 — the admin's food table edits. */
@Injectable()
export class AdminFoodsService {
  constructor(@InjectModel(Food.name) private model: Model<FoodDocument>) {}

  async list(search: string | undefined, needsReview: boolean | undefined): Promise<FoodResponseDto[]> {
    const filter: Record<string, unknown> = { deletedAt: null };
    if (needsReview) filter.needsReview = true;
    if (search?.trim()) {
      const pattern = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: pattern }, { aliases: pattern }];
    }
    const docs = await this.model.find(filter).sort({ name: 1 }).limit(500).exec();
    return docs.map((d) => FoodResponseDto.from(d));
  }

  async create(dto: CreateFoodDto): Promise<FoodResponseDto> {
    const name = dto.name.trim();
    if (await this.model.exists({ name })) throw new ConflictException(`A food named "${name}" already exists`);
    const servings = dto.servings.map((s) => ({ unit: s.unit.trim(), grams: s.grams }));
    const defaultServing = this.checkDefault(dto.defaultServing ?? null, servings);
    const aliases = cleanAliases(dto.aliases);
    const doc = await this.model.create({
      name,
      aliases,
      matchKeys: matchKeysFor(name, aliases),
      source: 'custom',
      sourceCode: null,
      per100g: { ...dto.per100g, fibre: dto.per100g.fibre ?? 0 },
      servings,
      defaultServing: defaultServing ?? servings[0]?.unit ?? null,
      needsReview: false,
      reviewReasons: [],
      editedFields: [],
      deletedAt: null,
    });
    return FoodResponseDto.from(doc);
  }

  async update(id: string, dto: UpdateFoodDto): Promise<FoodResponseDto> {
    const doc = Types.ObjectId.isValid(id) ? await this.model.findOne({ _id: id, deletedAt: null }).exec() : null;
    if (!doc) throw new NotFoundException(`Food ${id} not found`);

    if (dto.name !== undefined && dto.name.trim() !== doc.name) {
      const name = dto.name.trim();
      if (await this.model.exists({ name, _id: { $ne: doc._id } })) throw new ConflictException(`A food named "${name}" already exists`);
      doc.name = name;
    }
    if (dto.aliases !== undefined) doc.aliases = cleanAliases(dto.aliases);
    if (dto.per100g !== undefined) doc.per100g = { ...dto.per100g, fibre: dto.per100g.fibre ?? 0 };
    if (dto.servings !== undefined) doc.servings = dto.servings.map((s) => ({ unit: s.unit.trim(), grams: s.grams }));
    if (dto.defaultServing !== undefined) {
      doc.defaultServing = this.checkDefault(dto.defaultServing, doc.servings);
    } else if (doc.defaultServing && !doc.servings.some((s) => s.unit === doc.defaultServing)) {
      doc.defaultServing = doc.servings[0]?.unit ?? null;
    }
    if (dto.needsReview !== undefined) {
      doc.needsReview = dto.needsReview;
      if (!dto.needsReview) doc.reviewReasons = [];
    }

    const edited = new Set(doc.editedFields ?? []);
    for (const field of SEEDED_FIELDS) {
      if (dto[field] !== undefined) edited.add(field);
    }
    doc.editedFields = [...edited];
    doc.matchKeys = matchKeysFor(doc.name, doc.aliases);
    await doc.save();
    return FoodResponseDto.from(doc);
  }

  private checkDefault(value: string | null, servings: { unit: string }[]): string | null {
    if (value === null || value === '') return null;
    if (!servings.some((s) => s.unit === value)) throw new BadRequestException(`Default serving "${value}" is not one of the food's servings`);
    return value;
  }
}

function cleanAliases(aliases: string[]): string[] {
  const out: string[] = [];
  for (const a of aliases.map((x) => x.trim()).filter(Boolean)) {
    if (!out.includes(a)) out.push(a);
  }
  return out;
}
