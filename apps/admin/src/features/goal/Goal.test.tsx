import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ADMIN_KEY, fakeApi, type FakeGoal } from '@/test/fakeApi';
import { renderApp } from '@/test/renderApp';

const goal: FakeGoal = {
  startDate: '2026-11-25',
  startWeightKg: 110,
  targetDate: '2027-02-12',
  targetWeightKg: 98,
  weighInDay: 'wed',
  checkpoints: [
    { date: '2026-12-02', targetKg: 108.9 },
    { date: '2026-12-09', targetKg: 107.9 },
  ],
  progress: {
    latestWeighIn: { date: '2026-12-02', weightKg: 109.4 },
    checkpoint: { date: '2026-12-02', targetKg: 108.9 },
    onTrack: false,
    behindKg: 0.5,
    daysLeft: 72,
  },
};

async function openGoal() {
  renderApp();
  await userEvent.click(await screen.findByRole('link', { name: 'Goal' }));
  await screen.findByRole('heading', { name: 'Goal' });
}

describe('Goal in the admin (Story 19-03)', () => {
  beforeEach(() => {
    sessionStorage.setItem('thryve.adminKey.local', ADMIN_KEY);
    window.history.pushState({}, '', '/');
  });
  afterEach(() => vi.unstubAllGlobals());

  it('sets a new goal; the server fills the weekly checkpoints', async () => {
    const api = fakeApi({ goal: null });
    await openGoal();
    expect(await screen.findByText('No goal yet.')).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Start date'), '2026-11-25');
    await userEvent.type(screen.getByLabelText('Start weight (kg)'), '110');
    await userEvent.type(screen.getByLabelText('Target date'), '2027-02-12');
    await userEvent.type(screen.getByLabelText('Target weight (kg)'), '98');
    await userEvent.selectOptions(screen.getByLabelText('Weigh-in day'), 'wed');
    await userEvent.click(screen.getByRole('button', { name: 'Save goal' }));

    await waitFor(() => expect(api.puts).toHaveLength(1));
    expect(api.puts[0]).toEqual({
      path: '/api/admin/goal',
      body: { startDate: '2026-11-25', startWeightKg: 110, targetDate: '2027-02-12', targetWeightKg: 98, weighInDay: 'wed' },
    });
  });

  it('shows status, checkpoints next to logged weight and waist, and saves edited checkpoints', async () => {
    const api = fakeApi({
      goal: structuredClone(goal),
      weightLogs: [
        { date: '2026-12-02', weightKg: 109.4, waistCm: 104 },
        { date: '2026-12-01', weightKg: 109.6 },
      ],
    });
    await openGoal();

    expect(await screen.findByText('0.5 kg behind')).toBeInTheDocument();
    expect(screen.getByText('72 days left')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Goal chart' })).toBeInTheDocument();

    const table = screen.getByRole('table', { name: 'Checkpoints' });
    const row = within(table).getByRole('row', { name: /2026-12-02/ });
    expect(within(row).getByText('109.4')).toBeInTheDocument();
    expect(within(row).getByText('104')).toBeInTheDocument();

    const target = screen.getByLabelText('Target for 2026-12-09');
    await userEvent.clear(target);
    await userEvent.type(target, '108.2');
    await userEvent.click(screen.getByRole('button', { name: 'Save checkpoints' }));

    await waitFor(() => expect(api.puts).toHaveLength(1));
    expect(api.puts[0].body).toEqual({
      startDate: '2026-11-25',
      startWeightKg: 110,
      targetDate: '2027-02-12',
      targetWeightKg: 98,
      weighInDay: 'wed',
      checkpoints: [
        { date: '2026-12-02', targetKg: 108.9 },
        { date: '2026-12-09', targetKg: 108.2 },
      ],
    });
  });
});
