import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ADMIN_KEY, fakeApi, type FakeDietMeal, type FakeFood } from '@/test/fakeApi';
import { renderApp } from '@/test/renderApp';

const option = (label: string, description: string, kcal = 430, protein = 25) => ({ label, description, kcal, protein, carbs: 40, fat: 10 });

const defaultPlan: FakeDietMeal[] = [
  { id: 'b', time: '08:00', name: 'Breakfast', options: [option('Vegetarian', '2 pesarattu, curd')] },
  { id: 'l', time: '13:30', name: 'Lunch', options: [option('Vegetarian', 'Rice, sambar', 650, 35)], prepNote: 'Soak chana' },
];

const food = (overrides: Partial<FakeFood>): FakeFood => ({
  id: overrides.id ?? 'f1',
  name: 'Plain dosa',
  aliases: ['dosa'],
  source: 'indb',
  sourceCode: 'BFP148',
  per100g: { kcal: 380, protein: 10, carbs: 64, fat: 9, fibre: 2 },
  servings: [{ unit: 'dosa', grams: 36 }],
  defaultServing: 'dosa',
  needsReview: false,
  reviewReasons: [],
  editedFields: [],
  ...overrides,
});

async function openDiet(link: 'Plan' | 'Foods' | 'Rules' = 'Plan') {
  renderApp();
  await userEvent.click(await screen.findByRole('link', { name: 'Diet' }));
  if (link !== 'Plan') await userEvent.click(await screen.findByRole('link', { name: link }));
}

describe('Diet plan in the admin (Story 18-03)', () => {
  beforeEach(() => {
    sessionStorage.setItem('thryve.adminKey.local', ADMIN_KEY);
    window.history.pushState({}, '', '/');
  });
  afterEach(() => vi.unstubAllGlobals());

  it('shows the default day and saves an edited meal', async () => {
    const api = fakeApi({ diet: { defaultPlan } });
    await openDiet();
    await screen.findByRole('heading', { name: 'Diet plan' });

    const name = await screen.findByLabelText('Meal 1 name');
    expect(name).toHaveValue('Breakfast');
    await userEvent.clear(name);
    await userEvent.type(name, 'Big breakfast');
    await userEvent.click(screen.getByRole('button', { name: 'Save Default day' }));

    await waitFor(() => expect(api.puts).toHaveLength(1));
    expect(api.puts[0].path).toBe('/api/admin/diet/default');
    const meals = api.puts[0].body?.meals as FakeDietMeal[];
    expect(meals.map((m) => [m.id, m.name, m.time])).toEqual([
      ['b', 'Big breakfast', '08:00'],
      ['l', 'Lunch', '13:30'],
    ]);
    expect(meals[1].prepNote).toBe('Soak chana');
    expect(await screen.findByText('Saved.')).toBeInTheDocument();
  });

  it('a weekday without its own plan uses the default; Copy from default starts one', async () => {
    const api = fakeApi({ diet: { defaultPlan } });
    await openDiet();
    await userEvent.click(await screen.findByRole('button', { name: /^Tuesday/ }));

    expect(await screen.findByText('Tuesday uses the default day.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Copy from default' }));
    expect(screen.getByLabelText('Meal 2 name')).toHaveValue('Lunch');
    await userEvent.click(screen.getByRole('button', { name: 'Save Tuesday' }));

    await waitFor(() => expect(api.puts.map((p) => p.path)).toEqual(['/api/admin/diet/weekdays/tue']));
    const meals = api.puts[0].body?.meals as FakeDietMeal[];
    expect(meals.map((m) => m.id)).toEqual([undefined, undefined]);
    expect(await screen.findByRole('button', { name: /^Tuesday · own plan/ })).toBeInTheDocument();
  });

  it('removes a weekday plan so it falls back to the default', async () => {
    const api = fakeApi({ diet: { defaultPlan, weekdays: { fri: [{ id: 'f', time: '13:00', name: 'Fish lunch', options: [option('Non-vegetarian', 'Mathi')] }] } } });
    await openDiet();
    await userEvent.click(await screen.findByRole('button', { name: /^Friday · own plan/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Remove Friday plan' }));

    await waitFor(() => expect(api.deletes).toEqual(['/api/admin/diet/weekdays/fri']));
    expect(await screen.findByText('Friday uses the default day.')).toBeInTheDocument();
  });

  it('adds a meal with two options and a date plan for a festival', async () => {
    const api = fakeApi({ diet: { defaultPlan } });
    await openDiet();
    await screen.findByLabelText('Meal 1 name');

    await userEvent.type(screen.getByLabelText('New date plan'), '2027-01-14');
    await userEvent.click(screen.getByRole('button', { name: 'Open date' }));
    await screen.findByText('2027-01-14 uses the default day.');
    await userEvent.click(screen.getByRole('button', { name: 'Start empty' }));
    await userEvent.click(screen.getByRole('button', { name: 'Add meal' }));
    await userEvent.type(screen.getByLabelText('Meal 1 name'), 'Pongal feast');
    await userEvent.clear(screen.getByLabelText('Meal 1 time'));
    await userEvent.type(screen.getByLabelText('Meal 1 time'), '12:30');
    await userEvent.type(screen.getByLabelText('Meal 1 option 1 label'), 'Festival');
    await userEvent.type(screen.getByLabelText('Meal 1 option 1 description'), 'One plate, no second helping');
    await userEvent.clear(screen.getByLabelText('Meal 1 option 1 kcal'));
    await userEvent.type(screen.getByLabelText('Meal 1 option 1 kcal'), '900');
    await userEvent.click(screen.getByRole('button', { name: 'Add option to meal 1' }));
    await userEvent.type(screen.getByLabelText('Meal 1 option 2 label'), 'Light');
    await userEvent.type(screen.getByLabelText('Meal 1 option 2 description'), 'Pongal only');
    await userEvent.click(screen.getByRole('button', { name: 'Save 2027-01-14' }));

    await waitFor(() => expect(api.puts.map((p) => p.path)).toEqual(['/api/admin/diet/dates/2027-01-14']));
    const meals = api.puts[0].body?.meals as FakeDietMeal[];
    expect(meals).toEqual([
      {
        time: '12:30',
        name: 'Pongal feast',
        prepNote: null,
        options: [
          { label: 'Festival', description: 'One plate, no second helping', kcal: 900, protein: 0, carbs: 0, fat: 0 },
          { label: 'Light', description: 'Pongal only', kcal: 0, protein: 0, carbs: 0, fat: 0 },
        ],
      },
    ]);
  });

  it('removes a meal', async () => {
    const api = fakeApi({ diet: { defaultPlan } });
    await openDiet();
    await screen.findByLabelText('Meal 1 name');
    await userEvent.click(screen.getByRole('button', { name: 'Remove meal 1' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save Default day' }));
    await waitFor(() => expect((api.puts[0].body?.meals as FakeDietMeal[]).map((m) => m.name)).toEqual(['Lunch']));
  });
});

describe('Food table in the admin (Story 18-03)', () => {
  beforeEach(() => {
    sessionStorage.setItem('thryve.adminKey.local', ADMIN_KEY);
    window.history.pushState({}, '', '/');
  });
  afterEach(() => vi.unstubAllGlobals());

  const foods = [
    food({ id: 'f1' }),
    food({ id: 'f2', name: 'Paneer', aliases: [], source: 'custom', sourceCode: 'estimate', needsReview: true, reviewReasons: ['estimated — check'], servings: [{ unit: 'piece', grams: 25 }], defaultServing: 'piece' }),
  ];

  it('lists foods and filters to the ones that need review', async () => {
    const api = fakeApi({ diet: { foods: foods.map((f) => ({ ...f })) } });
    await openDiet('Foods');
    const table = await screen.findByRole('table', { name: 'Foods' });
    await within(table).findByText('Paneer');
    expect(within(table).getByText('Plain dosa')).toBeInTheDocument();
    expect(within(table).getByText('estimated — check')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('checkbox', { name: 'Needs review only' }));
    await waitFor(() => expect(api.lastQuery('/api/admin/diet/foods').get('needsReview')).toBe('true'));
    await waitFor(() => expect(within(table).queryByText('Plain dosa')).not.toBeInTheDocument());
  });

  it('edits a food’s serving and marks it reviewed', async () => {
    const api = fakeApi({ diet: { foods: foods.map((f) => ({ ...f })) } });
    await openDiet('Foods');
    await userEvent.click(await screen.findByRole('button', { name: 'Edit Plain dosa' }));
    const grams = screen.getByLabelText('Serving 1 grams');
    await userEvent.clear(grams);
    await userEvent.type(grams, '50');
    await userEvent.click(screen.getByRole('button', { name: 'Save food' }));

    await waitFor(() => expect(api.patches).toHaveLength(1));
    expect(api.patches[0]).toMatchObject({ id: 'f1', body: { servings: [{ unit: 'dosa', grams: 50 }], defaultServing: 'dosa' } });

    await userEvent.click(await screen.findByRole('button', { name: 'Mark Paneer reviewed' }));
    await waitFor(() => expect(api.patches[1]).toEqual({ id: 'f2', body: { needsReview: false } }));
  });

  it('adds a food from the Unknown in logs list', async () => {
    const api = fakeApi({ diet: { foods: [food({ id: 'f1' })], unknownFoods: [{ name: 'kozhukattai', count: 3, lastDate: '2026-11-25' }] } });
    await openDiet('Foods');
    const unknown = await screen.findByRole('region', { name: 'Unknown in logs' });
    expect(within(unknown).getByText('kozhukattai')).toBeInTheDocument();
    expect(within(unknown).getByText('3×')).toBeInTheDocument();

    await userEvent.click(within(unknown).getByRole('button', { name: 'Add kozhukattai as a food' }));
    expect(screen.getByLabelText('Food name')).toHaveValue('kozhukattai');
    await userEvent.clear(screen.getByLabelText('kcal per 100 g'));
    await userEvent.type(screen.getByLabelText('kcal per 100 g'), '200');
    await userEvent.type(screen.getByLabelText('Serving 1 unit'), 'piece');
    await userEvent.clear(screen.getByLabelText('Serving 1 grams'));
    await userEvent.type(screen.getByLabelText('Serving 1 grams'), '50');
    await userEvent.click(screen.getByRole('button', { name: 'Save food' }));

    await waitFor(() => expect(api.posts.filter((p) => p.path === '/api/admin/diet/foods')).toHaveLength(1));
    expect(api.posts.find((p) => p.path === '/api/admin/diet/foods')?.body).toMatchObject({
      name: 'kozhukattai',
      per100g: { kcal: 200 },
      servings: [{ unit: 'piece', grams: 50 }],
    });
  });
});

describe('Food rules in the admin (Story 18-03)', () => {
  beforeEach(() => {
    sessionStorage.setItem('thryve.adminKey.local', ADMIN_KEY);
    window.history.pushState({}, '', '/');
  });
  afterEach(() => vi.unstubAllGlobals());

  it('edits, adds, reorders, removes and saves rules', async () => {
    const api = fakeApi({ diet: { rules: ['No added sugar', 'No fried food'] } });
    await openDiet('Rules');
    expect(await screen.findByLabelText('Rule 1')).toHaveValue('No added sugar');

    await userEvent.click(screen.getByRole('button', { name: 'Add rule' }));
    await userEvent.type(screen.getByLabelText('Rule 3'), 'Fish twice a week');
    await userEvent.click(screen.getByRole('button', { name: 'Move rule 3 up' }));
    await userEvent.click(screen.getByRole('button', { name: 'Remove rule 1' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save rules' }));

    await waitFor(() => expect(api.puts).toHaveLength(1));
    expect(api.puts[0]).toEqual({ path: '/api/admin/diet/rules', body: { rules: ['Fish twice a week', 'No fried food'] } });
  });
});
