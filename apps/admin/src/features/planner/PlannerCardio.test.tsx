import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ADMIN_KEY, exercise, fakeApi, type FakePlannerEntry } from '@/test/fakeApi';
import { renderApp } from '@/test/renderApp';

const treadmill = exercise({ id: 'tm', name: 'Incline Treadmill Walk', bodyParts: ['Cardio'] });
const walk: FakePlannerEntry = { id: 'e1', exerciseId: 'tm', name: 'Incline Treadmill Walk', sets: 3, reps: 10, weight: null, kind: 'sets' };
const timed: FakePlannerEntry = {
  ...walk,
  sets: 1,
  reps: 40,
  kind: 'timed',
  cardio: { minutes: 40, speedKmh: 5.5, inclinePct: 6, zone: 'Zone 2' },
  summary: '40 min · 5.5 km/h · 6% incline · Zone 2',
};

const column = (day: string) => screen.getByRole('region', { name: day });

async function openPlanner() {
  renderApp();
  await userEvent.click(await screen.findByRole('link', { name: 'Planner' }));
  await screen.findByRole('heading', { name: 'Weekly planner' });
}

describe('Cardio entries in the admin planner (Story 19-04)', () => {
  beforeEach(() => {
    sessionStorage.setItem('thryve.adminKey.local', ADMIN_KEY);
    window.history.pushState({}, '', '/');
  });
  afterEach(() => vi.unstubAllGlobals());

  it('shows a timed entry by its summary', async () => {
    fakeApi({ exercises: [treadmill], planner: { mon: [{ ...timed }] } });
    await openPlanner();
    const card = await within(column('Monday')).findByRole('listitem');
    expect(within(card).getByText('40 min · 5.5 km/h · 6% incline · Zone 2')).toBeInTheDocument();
  });

  it('turns an entry into timed cardio with intervals', async () => {
    const api = fakeApi({ exercises: [treadmill], planner: { mon: [{ ...walk }] } });
    await openPlanner();
    const card = await within(column('Monday')).findByRole('listitem');
    await userEvent.click(within(card).getByRole('button', { name: 'Edit' }));
    await userEvent.click(within(card).getByRole('checkbox', { name: 'Timed (cardio)' }));
    await userEvent.type(within(card).getByLabelText('Minutes'), '25');
    await userEvent.type(within(card).getByLabelText('Incline (%)'), '10');
    await userEvent.type(within(card).getByLabelText('Zone'), 'Intervals');
    await userEvent.type(within(card).getByLabelText('Rounds'), '6');
    await userEvent.type(within(card).getByLabelText('Work (min)'), '1');
    await userEvent.type(within(card).getByLabelText('Work note'), '10–12% incline');
    await userEvent.type(within(card).getByLabelText('Rest (min)'), '2');
    await userEvent.type(within(card).getByLabelText('Rest note'), 'easy');
    await userEvent.click(within(card).getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(api.patches).toHaveLength(1));
    expect(api.patches[0]).toEqual({
      id: 'e1',
      body: {
        cardio: {
          minutes: 25,
          inclinePct: 10,
          zone: 'Intervals',
          intervals: { rounds: 6, workMinutes: 1, workNote: '10–12% incline', restMinutes: 2, restNote: 'easy' },
        },
      },
    });
  });

  it('turns a timed entry back into sets', async () => {
    const api = fakeApi({ exercises: [treadmill], planner: { mon: [{ ...timed }] } });
    await openPlanner();
    const card = await within(column('Monday')).findByRole('listitem');
    await userEvent.click(within(card).getByRole('button', { name: 'Edit' }));
    expect(within(card).getByLabelText('Minutes')).toHaveValue('40');
    await userEvent.click(within(card).getByRole('checkbox', { name: 'Timed (cardio)' }));
    await userEvent.clear(within(card).getByLabelText('Sets'));
    await userEvent.type(within(card).getByLabelText('Sets'), '3');
    await userEvent.clear(within(card).getByLabelText('Reps'));
    await userEvent.type(within(card).getByLabelText('Reps'), '12');
    await userEvent.click(within(card).getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(api.patches).toHaveLength(1));
    expect(api.patches[0]).toEqual({ id: 'e1', body: { cardio: null, sets: 3, reps: 12 } });
  });

  it('needs minutes for a timed entry', async () => {
    const api = fakeApi({ exercises: [treadmill], planner: { mon: [{ ...walk }] } });
    await openPlanner();
    const card = await within(column('Monday')).findByRole('listitem');
    await userEvent.click(within(card).getByRole('button', { name: 'Edit' }));
    await userEvent.click(within(card).getByRole('checkbox', { name: 'Timed (cardio)' }));
    await userEvent.click(within(card).getByRole('button', { name: 'Save' }));
    expect(within(card).getByText('Minutes must be above 0')).toBeInTheDocument();
    expect(api.patches).toEqual([]);
  });
});
