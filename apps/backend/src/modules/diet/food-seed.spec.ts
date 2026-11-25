import { toFoodSeed, RawFood } from './food-seed';

/** Story 18-01 — turning a raw INDB/USDA row into a food document. */
describe('toFoodSeed', () => {
  const indbDosa: RawFood = {
    name: 'Plain dosa',
    aliases: ['dosa', 'dosai'],
    source: 'indb',
    sourceCode: 'BFP148',
    per100g: { kcal: 380.9, protein: 10.34, carbs: 64.1, fat: 9.2, fibre: 2.1 },
    servings: [{ unit: 'dosa', kcal: 137.6 }],
  };

  it('derives serving grams from per-serving kcal and kcal per 100 g', () => {
    const food = toFoodSeed(indbDosa);
    expect(food.servings).toEqual([{ unit: 'dosa', grams: 36 }]);
    expect(food.defaultServing).toBe('dosa');
    expect(food.needsReview).toBe(false);
    expect(food.reviewReasons).toEqual([]);
  });

  it('keeps grams given directly and uses the named default serving', () => {
    const food = toFoodSeed({
      name: 'Egg white',
      aliases: ['egg whites'],
      source: 'usda',
      sourceCode: '172183',
      per100g: { kcal: 52, protein: 10.9, carbs: 0.7, fat: 0.2, fibre: 0 },
      servings: [{ unit: 'egg white', grams: 33 }, { unit: 'cup', grams: 243 }],
      defaultServing: 'egg white',
    });
    expect(food.servings).toEqual([
      { unit: 'egg white', grams: 33 },
      { unit: 'cup', grams: 243 },
    ]);
    expect(food.defaultServing).toBe('egg white');
  });

  it('flags a serving over 1,000 kcal', () => {
    const food = toFoodSeed({ ...indbDosa, name: 'Kofta curry', servings: [{ unit: 'bowl', kcal: 4649 }] });
    expect(food.needsReview).toBe(true);
    expect(food.reviewReasons).toContain('serving over 1000 kcal (bowl)');
  });

  it('flags derived grams outside 10–1,000 g', () => {
    const food = toFoodSeed({ ...indbDosa, name: 'Tiny', servings: [{ unit: 'pinch', kcal: 1 }] });
    expect(food.needsReview).toBe(true);
    expect(food.reviewReasons).toContain('serving grams out of range (pinch)');
  });

  it('flags a food with no servings (per-100 g only)', () => {
    const food = toFoodSeed({ ...indbDosa, name: 'Sauce', servings: [] });
    expect(food.needsReview).toBe(true);
    expect(food.reviewReasons).toContain('no serving unit');
    expect(food.defaultServing).toBeNull();
  });

  it('skips a serving it cannot size (no kcal and no grams, or zero kcal per 100 g)', () => {
    const food = toFoodSeed({
      ...indbDosa,
      per100g: { kcal: 0, protein: 0, carbs: 0, fat: 0, fibre: 0 },
      servings: [{ unit: 'cup', kcal: 0 }, { unit: 'glass', grams: 250 }],
    });
    expect(food.servings).toEqual([{ unit: 'glass', grams: 250 }]);
  });

  it('flags an estimated food for review', () => {
    const food = toFoodSeed({ ...indbDosa, name: 'Paneer', source: 'custom', sourceCode: 'estimate', servings: [{ unit: 'piece', grams: 25 }] });
    expect(food.needsReview).toBe(true);
    expect(food.reviewReasons).toEqual(['estimated — check']);
  });

  it('builds normalised match keys from the name and aliases', () => {
    const food = toFoodSeed(indbDosa);
    expect(food.matchKeys).toEqual(['plain dosa', 'dosa', 'dosai']);
  });
});
