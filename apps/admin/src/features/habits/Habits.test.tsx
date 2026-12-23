import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ADMIN_KEY, fakeApi, type FakeHabit } from '@/test/fakeApi';
import { renderApp } from '@/test/renderApp';

const habit = (overrides: Partial<FakeHabit>): FakeHabit => ({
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
  ...overrides,
});

const habits = () => [
  habit({}),
  habit({ id: 'h2', name: 'Multivitamin', icon: 'pill', note: 'with lunch', group: 'supplements', timeOfDay: '13:30', remindersEnabled: true }),
  habit({ id: 'h3', name: 'Buy gym shoes', icon: 'book', repeat: 'once', date: '2026-11-28', note: null, group: 'health', streak: 0 }),
  habit({ id: 'h4', name: 'Long walk', icon: 'flame', repeat: 'specificDays', selectedDays: ['sat', 'sun'], note: null, group: 'health' }),
];

async function openHabits() {
  renderApp();
  await userEvent.click(await screen.findByRole('link', { name: 'Habits' }));
  await screen.findByRole('heading', { name: 'Habits' });
}

describe('Habits in the admin (Story 19-02)', () => {
  beforeEach(() => {
    sessionStorage.setItem('thryve.adminKey.local', ADMIN_KEY);
    window.history.pushState({}, '', '/');
  });
  afterEach(() => vi.unstubAllGlobals());

  it('lists habits by group with note, schedule, time and reminder, plus the last 7 days', async () => {
    fakeApi({
      habits: habits(),
      habitHistory: {
        h1: [
          { date: '2026-11-24', status: 'missed' },
          { date: '2026-11-25', status: 'done' },
        ],
      },
    });
    await openHabits();

    const supplements = await screen.findByRole('region', { name: 'Supplements' });
    expect(within(supplements).getByText('Multivitamin')).toBeInTheDocument();
    expect(within(supplements).getByText('with lunch')).toBeInTheDocument();
    expect(within(supplements).getByText(/Daily · 13:30 · reminder 10 min before/)).toBeInTheDocument();

    const health = screen.getByRole('region', { name: 'Health' });
    expect(within(health).getByText(/One time · 2026-11-28 · 09:00/)).toBeInTheDocument();
    expect(within(health).getByText(/Sat, Sun · 09:00/)).toBeInTheDocument();

    const daily = screen.getByRole('region', { name: 'Daily' });
    expect(await within(daily).findByLabelText('2026-11-25: done')).toBeInTheDocument();
    expect(within(daily).getByLabelText('2026-11-24: missed')).toBeInTheDocument();
    expect(within(daily).getByText('Streak 4')).toBeInTheDocument();
  });

  it('creates a specific-days habit with a note and group', async () => {
    const api = fakeApi({ habits: [] });
    await openHabits();
    await userEvent.click(screen.getByRole('button', { name: 'New habit' }));

    await userEvent.type(screen.getByLabelText('Name'), 'Sun for vitamin D');
    await userEvent.type(screen.getByLabelText('Note'), '15–20 min, 10 am–1 pm');
    await userEvent.selectOptions(screen.getByLabelText('Group'), 'health');
    await userEvent.selectOptions(screen.getByLabelText('Icon'), 'flame');
    await userEvent.selectOptions(screen.getByLabelText('Repeat'), 'specificDays');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Sat' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Tue' }));
    await userEvent.clear(screen.getByLabelText('Time'));
    await userEvent.type(screen.getByLabelText('Time'), '11:00');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Reminders' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save habit' }));

    await waitFor(() => expect(api.posts.filter((p) => p.path === '/api/habits')).toHaveLength(1));
    expect(api.posts.find((p) => p.path === '/api/habits')?.body).toEqual({
      name: 'Sun for vitamin D',
      icon: 'flame',
      repeat: 'specificDays',
      selectedDays: ['tue', 'sat'],
      timeOfDay: '11:00',
      remindersEnabled: true,
      remindBeforeMinutes: 10,
      note: '15–20 min, 10 am–1 pm',
      group: 'health',
    });
    expect(await screen.findByRole('region', { name: 'Health' })).toBeInTheDocument();
  });

  it('creates a one-time habit with its date', async () => {
    const api = fakeApi({ habits: [] });
    await openHabits();
    await userEvent.click(screen.getByRole('button', { name: 'New habit' }));
    await userEvent.type(screen.getByLabelText('Name'), 'Renew gym pass');
    await userEvent.selectOptions(screen.getByLabelText('Repeat'), 'once');
    await userEvent.type(screen.getByLabelText('Date'), '2027-01-15');
    await userEvent.click(screen.getByRole('button', { name: 'Save habit' }));

    await waitFor(() => expect(api.posts.find((p) => p.path === '/api/habits')?.body).toMatchObject({ repeat: 'once', date: '2027-01-15' }));
    expect(api.posts.find((p) => p.path === '/api/habits')?.body).not.toHaveProperty('selectedDays');
  });

  it('edits a habit’s note', async () => {
    const api = fakeApi({ habits: habits() });
    await openHabits();
    await userEvent.click(await screen.findByRole('button', { name: 'Edit Multivitamin' }));
    const note = screen.getByLabelText('Note');
    expect(note).toHaveValue('with lunch');
    await userEvent.clear(note);
    await userEvent.type(note, 'with lunch, after eating');
    await userEvent.click(screen.getByRole('button', { name: 'Save habit' }));

    await waitFor(() => expect(api.patches).toHaveLength(1));
    expect(api.patches[0]).toMatchObject({ id: 'h2', body: { name: 'Multivitamin', note: 'with lunch, after eating', group: 'supplements', timeOfDay: '13:30', remindersEnabled: true } });
  });

  it('deletes a habit only after confirming', async () => {
    const api = fakeApi({ habits: habits() });
    await openHabits();
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Water' }));
    expect(api.deletes).toEqual([]);
    expect(screen.getByText(/removes its history/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Confirm delete Water' }));

    await waitFor(() => expect(api.deletes).toEqual(['/api/habits/h1']));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Edit Water' })).not.toBeInTheDocument());
  });

  it('links a habit to Apple Health steps with a target (Story 19-06)', async () => {
    const api = fakeApi({ habits: habits() });
    await openHabits();
    await userEvent.click(await screen.findByRole('button', { name: 'Edit Water' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Tick from Apple Health steps' }));
    const target = screen.getByLabelText('Steps target');
    await userEvent.clear(target);
    await userEvent.type(target, '8000');
    await userEvent.click(screen.getByRole('button', { name: 'Save habit' }));

    await waitFor(() => expect(api.patches).toHaveLength(1));
    expect(api.patches[0].body).toMatchObject({ healthLink: { metric: 'steps', target: 8000 } });
  });

  it('removing the link sends null', async () => {
    const api = fakeApi({ habits: [habit({ healthLink: { metric: 'steps', target: 10000 } })] });
    await openHabits();
    await userEvent.click(await screen.findByRole('button', { name: 'Edit Water' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Tick from Apple Health steps' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save habit' }));
    await waitFor(() => expect(api.patches).toHaveLength(1));
    expect(api.patches[0].body).toMatchObject({ healthLink: null });
  });
});
