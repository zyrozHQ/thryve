import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ADMIN_KEY, exercise, fakeApi, type FakePlannerEntry } from '@/test/fakeApi';
import { renderApp } from '@/test/renderApp';

const curl = exercise({ id: 'curl', name: 'Alpha Curl' });
const press = exercise({ id: 'press', name: 'Bravo Press', bodyParts: ['Chest'] });
const mondayCurl: FakePlannerEntry = {
  id: 'e1',
  exerciseId: 'curl',
  name: 'Alpha Curl',
  imageUrl: curl.imageUrl,
  sets: 3,
  reps: 10,
  weight: 12.5,
};

const column = (day: string) => screen.getByRole('region', { name: day });

async function openPlanner() {
  renderApp();
  await userEvent.click(await screen.findByRole('link', { name: 'Planner' }));
  await screen.findByRole('heading', { name: 'Weekly planner' });
}

describe('Plan the week from admin (Story 13-05)', () => {
  beforeEach(() => {
    sessionStorage.setItem('thryve.adminKey.local', ADMIN_KEY);
    window.history.pushState({}, '', '/');
  });
  afterEach(() => vi.unstubAllGlobals());

  it('shows Monday to Sunday with each day’s exercises (Criterion 1)', async () => {
    fakeApi({ exercises: [curl, press], planner: { mon: [mondayCurl] } });
    await openPlanner();

    for (const day of [
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
      'Sunday',
    ]) {
      expect(column(day)).toBeInTheDocument();
    }
    const card = await within(column('Monday')).findByRole('listitem');
    expect(within(card).getByText('Alpha Curl')).toBeInTheDocument();
    expect(within(card).getByText('3 × 10 · 12.5 kg')).toBeInTheDocument();
    expect(within(card).getByRole('img', { name: 'Alpha Curl' })).toBeInTheDocument();
    expect(
      await within(column('Tuesday')).findByText('Rest day — add an exercise'),
    ).toBeInTheDocument();
  });

  it('adds an exercise from the catalog picker, blocking ones already in the day (Criterion 2)', async () => {
    const api = fakeApi({ exercises: [curl, press], planner: { mon: [mondayCurl] } });
    await openPlanner();
    await within(column('Monday')).findByText('Alpha Curl');

    await userEvent.click(within(column('Monday')).getByRole('button', { name: 'Add to Monday' }));
    const picker = await screen.findByRole('dialog', { name: 'Add to Monday' });

    const curlRow = (await within(picker).findByText('Alpha Curl')).closest('li') as HTMLElement;
    expect(
      within(curlRow).getByRole('button', { name: "Already in Monday's plan" }),
    ).toBeDisabled();

    const pressRow = within(picker).getByText('Bravo Press').closest('li') as HTMLElement;
    await userEvent.click(within(pressRow).getByRole('button', { name: 'Add' }));

    await waitFor(() =>
      expect(api.posts).toEqual([
        { path: '/api/planner/mon/exercises', body: { exerciseId: 'press' } },
      ]),
    );
    expect(await within(column('Monday')).findByText('Bravo Press')).toBeInTheDocument();
    expect(within(column('Monday')).getAllByText('3 × 10')).toHaveLength(1);
  });

  it('searches the picker by name', async () => {
    const api = fakeApi({ exercises: [curl, press] });
    await openPlanner();

    await userEvent.click(
      within(column('Tuesday')).getByRole('button', { name: 'Add to Tuesday' }),
    );
    const picker = await screen.findByRole('dialog', { name: 'Add to Tuesday' });
    await userEvent.type(
      within(picker).getByRole('searchbox', { name: 'Search by name' }),
      'press',
    );

    await waitFor(() => expect(api.lastQuery('/api/admin/exercises').get('search')).toBe('press'));
    expect(api.lastQuery('/api/admin/exercises').get('includeHidden')).toBeNull();
  });

  it("shows the server's duplicate message on a 409 (Criterion 2)", async () => {
    // The phone added it meanwhile: the admin's copy of Wednesday is stale.
    const api = fakeApi({ exercises: [curl, press] });
    await openPlanner();
    await within(column('Wednesday')).findByText('Rest day — add an exercise');
    api.planner.wed = [{ ...mondayCurl, id: 'e9' }];

    await userEvent.click(
      within(column('Wednesday')).getByRole('button', { name: 'Add to Wednesday' }),
    );
    const picker = await screen.findByRole('dialog', { name: 'Add to Wednesday' });
    const curlRow = (await within(picker).findByText('Alpha Curl')).closest('li') as HTMLElement;
    await userEvent.click(within(curlRow).getByRole('button', { name: 'Add' }));

    expect(await within(picker).findByRole('alert')).toHaveTextContent(
      "Already in Wednesday's plan",
    );
  });

  it('edits sets, reps and weight inline, with the app’s validation (Criterion 3)', async () => {
    const api = fakeApi({ exercises: [curl], planner: { mon: [mondayCurl] } });
    await openPlanner();
    const card = await within(column('Monday')).findByRole('listitem');

    await userEvent.click(within(card).getByRole('button', { name: 'Edit' }));
    await userEvent.clear(within(card).getByLabelText('Sets'));
    await userEvent.type(within(card).getByLabelText('Sets'), '0');
    await userEvent.click(within(card).getByRole('button', { name: 'Save' }));
    expect(within(card).getByText('Sets must be a whole number above 0')).toBeInTheDocument();
    expect(api.patches).toEqual([]);

    await userEvent.clear(within(card).getByLabelText('Sets'));
    await userEvent.type(within(card).getByLabelText('Sets'), '4');
    await userEvent.clear(within(card).getByLabelText('Reps'));
    await userEvent.type(within(card).getByLabelText('Reps'), '8');
    await userEvent.clear(within(card).getByLabelText('Weight (kg)'));
    await userEvent.type(within(card).getByLabelText('Weight (kg)'), '20');
    await userEvent.click(within(card).getByRole('button', { name: 'Save' }));

    await waitFor(() =>
      expect(api.patches).toEqual([{ id: 'e1', body: { sets: 4, reps: 8, weight: 20 } }]),
    );
    expect(await within(column('Monday')).findByText('4 × 8 · 20 kg')).toBeInTheDocument();
  });

  it('removes an exercise from a day (Criterion 4)', async () => {
    const api = fakeApi({ exercises: [curl], planner: { mon: [mondayCurl] } });
    await openPlanner();
    const card = await within(column('Monday')).findByRole('listitem');

    await userEvent.click(within(card).getByRole('button', { name: 'Remove Alpha Curl' }));

    await waitFor(() => expect(api.deletes).toEqual(['/api/planner/mon/exercises/e1']));
    expect(
      await within(column('Monday')).findByText('Rest day — add an exercise'),
    ).toBeInTheDocument();
  });
});
