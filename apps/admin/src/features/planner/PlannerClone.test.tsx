import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ADMIN_KEY, exercise, fakeApi, type FakePlannerEntry } from '@/test/fakeApi';
import { renderApp } from '@/test/renderApp';
import { cloneResultMessage } from './types';

const curl = exercise({ id: 'curl', name: 'Alpha Curl' });
const press = exercise({ id: 'press', name: 'Bravo Press', bodyParts: ['Chest'] });
const entry = (
  id: string,
  ex: { id: string; name: string },
  sets = 3,
  reps = 10,
  weight: number | null = null,
): FakePlannerEntry => ({
  id,
  exerciseId: ex.id,
  name: ex.name,
  sets,
  reps,
  weight,
});

const column = (day: string) => screen.getByRole('region', { name: day });

async function openPlanner() {
  renderApp();
  await userEvent.click(await screen.findByRole('link', { name: 'Planner' }));
  await screen.findByRole('heading', { name: 'Weekly planner' });
}

describe('Clone a day from admin (Story 14-01, Criterion 6)', () => {
  beforeEach(() => {
    sessionStorage.setItem('thryve.adminKey.local', ADMIN_KEY);
    window.history.pushState({}, '', '/');
  });
  afterEach(() => vi.unstubAllGlobals());

  it('lists the other six days with counts; empty days and the day itself are not offered', async () => {
    fakeApi({
      exercises: [curl, press],
      planner: { mon: [entry('m1', curl), entry('m2', press)] },
    });
    await openPlanner();
    await within(column('Monday')).findByText('Alpha Curl');

    const select = within(column('Thursday')).getByRole('combobox', {
      name: 'Clone into Thursday from',
    });
    const options = within(select).getAllByRole('option');
    expect(options.map((o) => o.textContent)).toEqual([
      'Clone from…',
      'Monday · 2 exercises',
      'Tuesday · 0 exercises',
      'Wednesday · 0 exercises',
      'Friday · 0 exercises',
      'Saturday · 0 exercises',
      'Sunday · 0 exercises',
    ]);
    expect(within(select).getByRole('option', { name: 'Monday · 2 exercises' })).toBeEnabled();
    expect(within(select).getByRole('option', { name: 'Tuesday · 0 exercises' })).toBeDisabled();
  });

  it('clones through the endpoint, shows the result and refreshes the day', async () => {
    const api = fakeApi({
      exercises: [curl, press],
      planner: {
        mon: [entry('m1', curl, 4, 8, 20), entry('m2', press)],
        thu: [entry('t1', press, 2, 15)],
      },
    });
    await openPlanner();
    await within(column('Monday')).findByText('Alpha Curl');

    await userEvent.selectOptions(
      within(column('Thursday')).getByRole('combobox', { name: 'Clone into Thursday from' }),
      'mon',
    );

    await waitFor(() =>
      expect(api.posts).toEqual([{ path: '/api/planner/thu/clone-from/mon', body: undefined }]),
    );
    expect(await within(column('Thursday')).findByRole('status')).toHaveTextContent(
      'Copied 1 exercise from Monday · 1 already in Thursday was skipped',
    );
    expect(await within(column('Thursday')).findByText('Alpha Curl')).toBeInTheDocument();
    expect(within(column('Thursday')).getByText('4 × 8 · 20 kg')).toBeInTheDocument();
  });
});

describe('cloneResultMessage (Story 14-01, Criterion 3)', () => {
  const base = { day: 'thu' as const, exercises: [] };

  it('reports copies and skipped duplicates', () => {
    expect(
      cloneResultMessage(
        { ...base, copied: 5, skippedDuplicates: 2, skippedHidden: 0 },
        'Monday',
        'Thursday',
      ),
    ).toBe('Copied 5 exercises from Monday · 2 already in Thursday were skipped');
  });

  it('says nothing to copy when the target already has everything', () => {
    expect(
      cloneResultMessage(
        { ...base, copied: 0, skippedDuplicates: 3, skippedHidden: 0 },
        'Monday',
        'Thursday',
      ),
    ).toBe("Nothing to copy — Thursday already has all of Monday's exercises.");
  });

  it('mentions hidden exercises and an empty source', () => {
    expect(
      cloneResultMessage(
        { ...base, copied: 1, skippedDuplicates: 0, skippedHidden: 1 },
        'Monday',
        'Thursday',
      ),
    ).toBe('Copied 1 exercise from Monday · 1 hidden exercise was skipped');
    expect(
      cloneResultMessage(
        { ...base, copied: 0, skippedDuplicates: 0, skippedHidden: 0 },
        'Monday',
        'Thursday',
      ),
    ).toBe('Nothing to copy — Monday has no exercises.');
  });
});
