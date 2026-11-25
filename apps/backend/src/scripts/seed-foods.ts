import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { getModelToken } from '@nestjs/mongoose';
import { readFileSync } from 'fs';
import { join } from 'path';
import { Model } from 'mongoose';
import { AppModule } from '../app.module';
import { FoodSeed, RawFood, toFoodSeed } from '../modules/diet/food-seed';
import { Food, FoodDocument } from '../modules/diet/schemas/food.schema';

/**
 * Story 18-01 — loads `dataset/diet/foods.json` (built by
 * `dataset/scripts/build_food_table.py` from INDB and USDA; git-ignored,
 * INDB has no stated licence) into the `foods` collection.
 *
 * Upserts by name. A `custom` food is never touched, and a field listed in a
 * food's `editedFields` (a hand edit in the admin, Story 18-03) is kept.
 */

// scripts/ -> src/ -> backend/ -> apps/ -> repo root -> dataset/
const FOODS_PATH = join(__dirname, '../../../../dataset/diet/foods.json');

const SEEDED_FIELDS: (keyof FoodSeed)[] = [
  'aliases',
  'source',
  'sourceCode',
  'per100g',
  'servings',
  'defaultServing',
  'needsReview',
  'reviewReasons',
];

export interface FoodSeedResult {
  upserted: number;
  skippedCustom: number;
  needsReview: string[];
}

export async function applyFoodSeed(model: Model<FoodDocument>, rawFoods: RawFood[]): Promise<FoodSeedResult> {
  const result: FoodSeedResult = { upserted: 0, skippedCustom: 0, needsReview: [] };

  for (const raw of rawFoods) {
    const seed = toFoodSeed(raw);
    const existing = await model.findOne({ name: seed.name }).lean().exec();

    if (existing?.source === 'custom') {
      result.skippedCustom++;
      continue;
    }

    const edited = new Set(existing?.editedFields ?? []);
    const set: Record<string, unknown> = {};
    for (const field of SEEDED_FIELDS) {
      if (!edited.has(field)) set[field] = seed[field];
    }
    // Match keys follow whatever name/aliases the food ends up with.
    const aliases = edited.has('aliases') ? (existing?.aliases ?? []) : seed.aliases;
    set.matchKeys = matchKeys(seed.name, aliases);

    await model
      .updateOne({ name: seed.name }, { $set: set, $setOnInsert: { name: seed.name, editedFields: [], deletedAt: null } }, { upsert: true })
      .exec();
    result.upserted++;
    if (seed.needsReview && !edited.has('needsReview')) result.needsReview.push(seed.name);
  }
  return result;
}

function matchKeys(name: string, aliases: string[]): string[] {
  return toFoodSeed({ name, aliases, source: 'custom', sourceCode: null, per100g: { kcal: 0, protein: 0, carbs: 0, fat: 0, fibre: 0 }, servings: [] }).matchKeys;
}

export function loadRawFoods(path = FOODS_PATH): RawFood[] {
  return JSON.parse(readFileSync(path, 'utf-8')) as RawFood[];
}

async function main(): Promise<void> {
  const logger = new Logger('SeedFoods');
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
  try {
    const model = app.get<Model<FoodDocument>>(getModelToken(Food.name));
    const raw = loadRawFoods();
    const result = await applyFoodSeed(model, raw);
    logger.log(`Foods: ${result.upserted} upserted, ${result.skippedCustom} custom skipped, ${result.needsReview.length} need review`);
    for (const name of result.needsReview) logger.warn(`Needs review: ${name}`);
  } finally {
    await app.close();
  }
}

if (require.main === module) {
  main().catch((err: unknown) => {
    console.error(err);
    process.exit(1);
  });
}
