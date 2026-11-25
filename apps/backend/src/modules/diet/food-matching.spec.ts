import { normaliseFoodName, normaliseUnit, resolveGrams } from './food-matching';

/** Story 18-01 — matching typed food names and units to the food table. */
describe('normaliseFoodName', () => {
  it.each([
    ['Plain Dosa', 'plain dosa'],
    ['  egg   whites ', 'egg white'],
    ['Idlis', 'idli'],
    ["Mom's sambar!", 'moms sambar'],
    ['soya chunks', 'soya chunk'],
    ['glass', 'glass'],
    ['dal', 'dal'],
  ])('%s → %s', (input, expected) => {
    expect(normaliseFoodName(input)).toBe(expected);
  });
});

describe('normaliseUnit', () => {
  it.each([
    [undefined, null],
    ['', null],
    ['g', 'g'],
    ['grams', 'g'],
    ['gm', 'g'],
    ['ml', 'g'],
    ['Cups', 'cup'],
    ['pieces', 'piece'],
    ['nos', 'piece'],
    ['pc', 'piece'],
    ['bowls', 'bowl'],
    ['tbsp', 'tablespoon'],
    ['tsp', 'teaspoon'],
  ])('%s → %s', (input, expected) => {
    expect(normaliseUnit(input)).toBe(expected);
  });
});

describe('resolveGrams', () => {
  const dosa = {
    name: 'Plain dosa',
    servings: [{ unit: 'dosa', grams: 36 }, { unit: 'cup', grams: 200 }],
    defaultServing: 'dosa',
  };

  it('uses the default serving when no unit is given', () => {
    expect(resolveGrams(dosa, 2, null)).toEqual({ unit: 'dosa', grams: 72 });
  });

  it('treats "piece" as the default serving', () => {
    expect(resolveGrams(dosa, 3, 'piece')).toEqual({ unit: 'dosa', grams: 108 });
  });

  it('matches a named serving, singular or plural', () => {
    expect(resolveGrams(dosa, 1.5, 'cup')).toEqual({ unit: 'cup', grams: 300 });
    expect(resolveGrams(dosa, 2, 'dosa')).toEqual({ unit: 'dosa', grams: 72 });
  });

  it('takes grams directly', () => {
    expect(resolveGrams(dosa, 150, 'g')).toEqual({ unit: 'g', grams: 150 });
  });

  it('returns null for a unit the food does not have', () => {
    expect(resolveGrams(dosa, 1, 'bowl')).toBeNull();
  });

  it('returns null when there is no unit and no default serving', () => {
    expect(resolveGrams({ ...dosa, defaultServing: null }, 1, null)).toBeNull();
  });
});
