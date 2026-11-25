import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ADMIN_KEY, dateKey, exercise, fakeApi, type FakePlannerEntry } from '@/test/fakeApi';
import { renderApp } from '@/test/renderApp';
import { formatDateLabel } from './CalendarPage';

const curl = exercise({ id: 'curl', name: 'Alpha Curl' });
const press = exercise({ id: 'press', name: 'Bravo Press', bodyParts: ['Chest'] });
const entry = (ex: { id: string; name: string }, id = `e-${ex.id}`): FakePlannerEntry => ({
  id,
  exerciseId: ex.id,
  name: ex.name,
  sets: 3,
  reps: 10,
  weight: null,
});

const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
function dayIn(n: number): Date {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + n);
  return d;
}
const TODAY = dateKey(dayIn(0));
const TOMORROW = dateKey(dayIn(1));
const IN_TWO = dateKey(dayIn(2));
const weekdayIn = (n: number) => WEEKDAYS[dayIn(n).getDay()];
const label = (n: number) => formatDateLabel(dateKey(dayIn(n)));

async function openCalendar() {
  renderApp();
  await userEvent.click(await screen.findByRole('link', { name: 'Calendar' }));
  await screen.findByRole('heading', { name: 'Calendar' });
}

const dayButton = (n: number) =>
  screen.findByRole('button', { name: new RegExp(`^${label(n)}\\b`) });
const editor = (n: number) => screen.findByRole('region', { name: `Plan for ${label(n)}` });

describe('Calendar — plan dates from admin (Story 17-05)', () => {
  beforeEach(() => {
    sessionStorage.setItem('thryve.adminKey.local', ADMIN_KEY);
    window.history.pushState({}, '', '/');
  });
  afterEach(() => vi.unstubAllGlobals());

  it('shows about 3 months of dates with exercise counts and one-time marks', async () => {
    const api = fakeApi({
      exercises: [curl, press],
      planner: { [weekdayIn(1)]: [entry(curl)] },
      datedPlans: { [TODAY]: [] },
    });
    await openCalendar();

    expect(await dayButton(0)).toHaveAccessibleName(`${label(0)} — rest, one-time`);
    expect(await dayButton(1)).toHaveAccessibleName(`${label(1)} — 1 exercise`);
    const range = api.lastQuery('/api/planner/dates');
    const from = new Date(`${range.get('from')}T12:00:00`);
    const to = new Date(`${range.get('to')}T12:00:00`);
    expect(from.getDay()).toBe(1); // weeks start on Monday
    expect(Math.round((to.getTime() - from.getTime()) / 86_400_000) + 1).toBe(91); // 13 weeks
  });

  it("opens a date's plan — today by default — showing whether it's one-time or weekly", async () => {
    fakeApi({ exercises: [curl], planner: { [weekdayIn(1)]: [entry(curl)] } });
    await openCalendar();

    expect(within(await editor(0)).getByText('Weekly plan')).toBeInTheDocument();
    await userEvent.click(await dayButton(1));
    const panel = await editor(1);
    expect(await within(panel).findByText('Alpha Curl')).toBeInTheDocument();
    expect(within(panel).getByText('Weekly plan')).toBeInTheDocument();
  });

  it('adding to a date makes it one-time and leaves the weekly plan alone', async () => {
    const api = fakeApi({ exercises: [curl, press], planner: { [weekdayIn(1)]: [entry(curl)] } });
    await openCalendar();
    await userEvent.click(await dayButton(1));
    const panel = await editor(1);
    await within(panel).findByText('Alpha Curl');

    await userEvent.click(within(panel).getByRole('button', { name: `Add to ${label(1)}` }));
    const picker = await screen.findByRole('dialog', { name: `Add to ${label(1)}` });
    const pressRow = (await within(picker).findByText('Bravo Press')).closest('li') as HTMLElement;
    await userEvent.click(within(pressRow).getByRole('button', { name: 'Add' }));

    await waitFor(() =>
      expect(api.posts).toEqual([
        { path: `/api/planner/dates/${TOMORROW}/exercises`, body: { exerciseId: 'press' } },
      ]),
    );
    expect(await within(panel).findByText('Bravo Press')).toBeInTheDocument();
    expect(await within(panel).findByText('One-time plan')).toBeInTheDocument();
    expect(api.planner[weekdayIn(1)].map((e) => e.exerciseId)).toEqual(['curl']);
    expect(await dayButton(1)).toHaveAccessibleName(`${label(1)} — 2 exercises, one-time`);
  });

  it('edits and removes entries on a date', async () => {
    const api = fakeApi({ exercises: [curl], datedPlans: { [TOMORROW]: [entry(curl)] } });
    await openCalendar();
    await userEvent.click(await dayButton(1));
    const panel = await editor(1);

    await userEvent.click(await within(panel).findByRole('button', { name: 'Remove Alpha Curl' }));
    await waitFor(() =>
      expect(api.deletes).toEqual([`/api/planner/dates/${TOMORROW}/exercises/e-curl`]),
    );
    expect(await within(panel).findByText('Rest day — add an exercise')).toBeInTheDocument();
  });

  it('resets a one-time date to the weekly plan after confirming', async () => {
    const api = fakeApi({
      exercises: [curl],
      planner: { [weekdayIn(1)]: [entry(curl)] },
      datedPlans: { [TOMORROW]: [] },
    });
    await openCalendar();
    await userEvent.click(await dayButton(1));
    const panel = await editor(1);

    await userEvent.click(
      await within(panel).findByRole('button', { name: 'Reset to weekly plan' }),
    );
    expect(api.deletes).toEqual([]);
    await userEvent.click(within(panel).getByRole('button', { name: 'Confirm reset' }));

    await waitFor(() => expect(api.deletes).toEqual([`/api/planner/dates/${TOMORROW}`]));
    expect(await within(panel).findByText('Weekly plan')).toBeInTheDocument();
    expect(await within(panel).findByText('Alpha Curl')).toBeInTheDocument();
  });

  it('moves a one-time plan to another date and opens it there', async () => {
    const api = fakeApi({ exercises: [curl], datedPlans: { [TOMORROW]: [entry(curl)] } });
    await openCalendar();
    await userEvent.click(await dayButton(1));
    const panel = await editor(1);

    const input = await within(panel).findByLabelText('Move to date');
    await userEvent.clear(input);
    await userEvent.type(input, IN_TWO);
    await userEvent.click(within(panel).getByRole('button', { name: 'Move' }));

    await waitFor(() =>
      expect(api.posts).toEqual([
        { path: `/api/planner/dates/${TOMORROW}/move`, body: { to: IN_TWO } },
      ]),
    );
    expect(await within(await editor(2)).findByText('Alpha Curl')).toBeInTheDocument();
    expect(await dayButton(1)).toHaveAccessibleName(`${label(1)} — rest`);
  });

  it('shows past dates read-only', async () => {
    const yesterday = dateKey(dayIn(-1));
    fakeApi({ exercises: [curl], datedPlans: { [yesterday]: [entry(curl)] } });
    await openCalendar();

    // Yesterday is in the grid unless today is Monday (the grid starts this week).
    if (dayIn(0).getDay() === 1) return;
    await userEvent.click(await dayButton(-1));
    const panel = await editor(-1);
    expect(await within(panel).findByText('Alpha Curl')).toBeInTheDocument();
    expect(within(panel).getByText('Past day — read only')).toBeInTheDocument();
    expect(within(panel).queryByRole('button', { name: `Add to ${label(-1)}` })).toBeNull();
    expect(within(panel).queryByRole('button', { name: 'Remove Alpha Curl' })).toBeNull();
    expect(within(panel).queryByRole('button', { name: 'Reset to weekly plan' })).toBeNull();
  });
});
