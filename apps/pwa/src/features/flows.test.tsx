import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { DietDay, Habit } from '@/core/api/types';
import { todayYmd } from '@/core/dates';
import { apiKeyStore } from '@/core/storage';
import { ConnectScreen } from '@/features/connect/ConnectScreen';
import { FoodLogSheet } from '@/features/diet/FoodLogSheet';
import { HabitFormScreen } from '@/features/habits/HabitFormScreen';
import { parseTarget, targetLabel, targetQuery, targetReturnPath } from '@/features/planner/plannerTarget';
import { WorkoutScreen } from '@/features/workout/WorkoutScreen';
import { mockApi, renderWithProviders } from '@/test/mockApi';

const habit = (overrides: Partial<Habit> = {}): Habit => ({
  id: 'h1',
  name: 'Water',
  icon: 'waterDrop',
  repeat: 'daily',
  timeOfDay: '09:00',
  remindersEnabled: false,
  remindBeforeMinutes: 10,
  note: '3.5 L',
  group: 'daily',
  streak: 4,
  isDone: false,
  ...overrides,
});

describe('Connect screen', () => {
  it('rejects a wrong key and keeps the right one on the device', async () => {
    mockApi({
      'GET /habits': (call) => (call.headers['X-API-Key'] === 'good-key' ? { data: [] } : { status: 401 }),
    });
    const onConnected = vi.fn();
    render(<ConnectScreen onConnected={onConnected} />);

    await userEvent.type(screen.getByLabelText('API KEY'), 'bad-key');
    await userEvent.click(screen.getByRole('button', { name: 'CONNECT' }));
    expect(await screen.findByText(/doesn't match the server's API_KEY/)).toBeInTheDocument();
    expect(apiKeyStore.get()).toBeNull();

    await userEvent.clear(screen.getByLabelText('API KEY'));
    await userEvent.type(screen.getByLabelText('API KEY'), 'good-key');
    await userEvent.click(screen.getByRole('button', { name: 'CONNECT' }));
    await waitFor(() => expect(onConnected).toHaveBeenCalled());
    expect(apiKeyStore.get()).toBe('good-key');
  });
});

describe('Workout dashboard', () => {
  beforeEach(() => apiKeyStore.set('k'));

  it("shows today's habits grouped and checks one off", async () => {
    let done = false;
    const today = todayYmd();
    const calls = mockApi({
      'GET /weight-logs': { data: [] },
      'GET /goal': { data: null },
      'GET /workout-sessions/week-summary': { data: [] },
      'GET /workout-sessions/today': { data: { day: 'thu', isRestDay: false, exercises: [] } },
      'GET /habits/due': () => ({ data: [habit({ isDone: done }), habit({ id: 'h2', name: 'Multivitamin', group: 'supplements', note: null })] }),
      [`POST /habits/h1/completions/${today}`]: () => {
        done = true;
        return { status: 201, data: {} };
      },
    });
    renderWithProviders(<WorkoutScreen />);

    expect(await screen.findByText('Water — 3.5 L')).toBeInTheDocument();
    expect(screen.getByText('SUPPLEMENTS')).toBeInTheDocument();
    expect(screen.getByText("TODAY'S WORKOUT")).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Check off Water' }));
    await waitFor(() => expect(calls.some((c) => c.method === 'POST' && c.path === `/habits/h1/completions/${today}`)).toBe(true));
    expect(await screen.findByRole('button', { name: 'Un-check Water' })).toBeInTheDocument();
    expect(calls.every((c) => c.headers['X-API-Key'] === 'k')).toBe(true);
  });
});

describe('Habit form', () => {
  beforeEach(() => apiKeyStore.set('k'));

  it('needs a name and at least one day for Specific Days, then creates the habit', async () => {
    const calls = mockApi({ 'POST /habits': { status: 201, data: habit() } });
    renderWithProviders(<HabitFormScreen />, { path: '/habits/new', route: '/habits/new' });

    const save = screen.getByRole('button', { name: 'SAVE CHANGES' });
    expect(save).toBeDisabled();
    await userEvent.type(screen.getByLabelText('HABIT NAME'), 'Walk');
    await userEvent.click(screen.getByRole('radio', { name: 'Specific Days' }));
    expect(save).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'MONDAY' }));
    await userEvent.click(screen.getByRole('button', { name: 'THURSDAY' }));
    await userEvent.click(screen.getByRole('radio', { name: 'Supplements' }));
    expect(save).toBeEnabled();
    await userEvent.click(save);

    await waitFor(() => expect(calls.find((c) => c.method === 'POST')).toBeDefined());
    expect(calls.find((c) => c.method === 'POST')?.body).toMatchObject({ name: 'Walk', repeat: 'specificDays', selectedDays: ['mon', 'thu'], group: 'supplements', note: null });
  });
});

describe('Food log', () => {
  beforeEach(() => apiKeyStore.set('k'));

  it('picks a food, adjusts the amount and saves the meal log', async () => {
    const savedDay = { date: '2026-11-26' } as DietDay;
    const calls = mockApi({
      'GET /diet/foods': { data: [{ id: 'f1', name: 'Idli', servings: [{ unit: 'piece', grams: 40 }], defaultServing: 'piece' }] },
      'POST /diet/calculate': (call) => {
        const items = (call.body as { items: { food: string; amount: number }[] }).items;
        return {
          data: {
            items: items.map((i) => ({ input: i, status: 'matched', foodName: i.food, unit: 'piece', grams: 40 * i.amount, nutrients: { kcal: 58 * i.amount, protein: 2 * i.amount, carbs: 12, fat: 0.2, fibre: 1 } })),
            totals: { kcal: items.reduce((s, i) => s + 58 * i.amount, 0), protein: items.reduce((s, i) => s + 2 * i.amount, 0), carbs: 0, fat: 0, fibre: 0 },
          },
        };
      },
      'PUT /diet/days/2026-11-26/meals/m1/log': { data: savedDay },
    });
    const onSaved = vi.fn();
    render(<FoodLogSheet target={{ kind: 'meal', id: 'm1', name: 'Breakfast' }} date="2026-11-26" onClose={() => undefined} onSaved={onSaved} />);

    await userEvent.click(screen.getByRole('button', { name: /ADD A FOOD/ }));
    await userEvent.type(screen.getByLabelText('Search foods'), 'idl');
    await userEvent.click(await screen.findByRole('button', { name: /Idli/ }));
    expect(await screen.findByText('58 kcal · 2 g protein')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'More' }));
    expect(await screen.findByText('87 kcal · 3 g protein')).toBeInTheDocument();

    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(savedDay));
    expect(calls.find((c) => c.method === 'PUT')?.body).toEqual({ kind: 'items', items: [{ food: 'Idli', amount: 1.5 }] });
  });
});

describe('Planner targets', () => {
  it('round-trips weekday and date targets through the URL', () => {
    const weekday = parseTarget(new URLSearchParams(targetQuery({ kind: 'weekday', day: 'mon' })));
    expect(weekday).toEqual({ kind: 'weekday', day: 'mon' });
    expect(targetLabel(weekday!)).toBe('MONDAY');
    expect(targetReturnPath(weekday!)).toBe('/progress/planner?day=mon');

    const date = parseTarget(new URLSearchParams(targetQuery({ kind: 'date', date: '2026-11-26', swap: 'e1' })));
    expect(date).toEqual({ kind: 'date', date: '2026-11-26', swap: 'e1' });
    expect(targetLabel(date!)).toBe('THU 26 NOV');
    expect(parseTarget(new URLSearchParams('target=date:2026-02-30'))).toBeNull();
  });
});
