import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ADMIN_KEY, exercise, fakeApi } from '@/test/fakeApi';
import { renderApp } from '@/test/renderApp';

const rowOf = (name: string) => screen.getByText(name).closest('tr') as HTMLElement;

describe('Bulk hide/unhide and equipment filter (Story 13-08)', () => {
  beforeEach(() => {
    sessionStorage.setItem('thryve.adminKey.local', ADMIN_KEY);
    window.history.pushState({}, '', '/');
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  const threeExercises = () => [
    exercise({ id: 'a', name: 'Alpha Curl' }),
    exercise({ id: 'b', name: 'Bravo Press' }),
    exercise({ id: 'c', name: 'Charlie Row', hidden: true }),
  ];

  it('filters by equipment, for both the list and the counts (Criterion 1)', async () => {
    const api = fakeApi();
    renderApp();
    await screen.findByText('Alpha Curl');

    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Equipment' }), 'Barbell');

    await waitFor(() => expect(api.lastQuery('/api/admin/exercises').get('equipment')).toBe('Barbell'));
    expect(api.lastQuery('/api/admin/exercises/stats').get('equipment')).toBe('Barbell');
  });

  it("offers Lyfta's new body parts and equipment as filters (Story 16-03)", async () => {
    const api = fakeApi();
    renderApp();
    await screen.findByText('Alpha Curl');

    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Equipment' }), 'EZ Barbell');
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Body part' }), 'Plyometrics');

    await waitFor(() => expect(api.lastQuery('/api/admin/exercises').get('equipment')).toBe('EZ Barbell'));
    expect(api.lastQuery('/api/admin/exercises').get('bodyPart')).toBe('Plyometrics');
  });

  it('selects rows one by one or the whole page, and shows the selection bar (Criteria 2, 3)', async () => {
    fakeApi({ exercises: threeExercises() });
    renderApp();
    await screen.findByText('Alpha Curl');
    expect(screen.queryByText(/selected/)).toBeNull();

    await userEvent.click(within(rowOf('Alpha Curl')).getByRole('checkbox', { name: 'Select Alpha Curl' }));
    expect(screen.getByText('1 selected')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('checkbox', { name: 'Select all on this page' }));
    expect(screen.getByText('3 selected')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('checkbox', { name: 'Select all on this page' }));
    expect(screen.queryByText(/selected/)).toBeNull();
  });

  it('hides every selected exercise in one request after confirmation (Criterion 4)', async () => {
    const api = fakeApi({ exercises: threeExercises() });
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    renderApp();
    await screen.findByText('Alpha Curl');

    await userEvent.click(within(rowOf('Alpha Curl')).getByRole('checkbox'));
    await userEvent.click(within(rowOf('Bravo Press')).getByRole('checkbox'));
    await userEvent.click(screen.getByRole('button', { name: 'Hide selected' }));

    expect(confirm).toHaveBeenCalledWith(expect.stringContaining('2 exercises'));
    await waitFor(() => expect(api.posts).toEqual([{ path: '/api/admin/exercises/hide-batch', body: { ids: ['a', 'b'] } }]));
    await waitFor(() => expect(screen.queryByText(/selected/)).toBeNull());
  });

  it("doesn't hide when the confirmation is cancelled", async () => {
    const api = fakeApi({ exercises: threeExercises() });
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    renderApp();
    await screen.findByText('Alpha Curl');

    await userEvent.click(within(rowOf('Alpha Curl')).getByRole('checkbox'));
    await userEvent.click(screen.getByRole('button', { name: 'Hide selected' }));

    expect(api.posts).toEqual([]);
    expect(screen.getByText('1 selected')).toBeInTheDocument();
  });

  it('unhides every selected exercise in one request (Criterion 4)', async () => {
    const api = fakeApi({ exercises: threeExercises() });
    renderApp();
    await screen.findByText('Charlie Row');

    await userEvent.click(within(rowOf('Charlie Row')).getByRole('checkbox'));
    await userEvent.click(screen.getByRole('button', { name: 'Unhide selected' }));

    await waitFor(() => expect(api.posts).toEqual([{ path: '/api/admin/exercises/unhide-batch', body: { ids: ['c'] } }]));
    await waitFor(() => expect(screen.queryByText(/selected/)).toBeNull());
  });

  it('offers to select every matching exercise once the whole page is selected (Criterion 6)', async () => {
    fakeApi({ exercises: threeExercises(), totalItems: 409 });
    renderApp();
    await screen.findByText('Alpha Curl');
    expect(screen.queryByRole('button', { name: /Select all 409/ })).toBeNull();

    await userEvent.click(screen.getByRole('checkbox', { name: 'Select all on this page' }));
    expect(screen.getByText('3 selected')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Select all 409 matching exercises' }));
    expect(screen.getByText('All 409 matching selected')).toBeInTheDocument();
  });

  it("doesn't offer it when everything already fits on one page", async () => {
    fakeApi({ exercises: threeExercises() });
    renderApp();
    await screen.findByText('Alpha Curl');

    await userEvent.click(screen.getByRole('checkbox', { name: 'Select all on this page' }));
    expect(screen.queryByRole('button', { name: /matching exercises/ })).toBeNull();
  });

  it('hides every matching exercise with the current filters, after confirmation (Criterion 6)', async () => {
    const api = fakeApi({ exercises: threeExercises(), totalItems: 409 });
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    renderApp();
    await screen.findByText('Alpha Curl');

    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Equipment' }), 'Barbell');
    await userEvent.click(screen.getByRole('button', { name: /Missing video/ }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select all on this page' }));
    await userEvent.click(screen.getByRole('button', { name: 'Select all 409 matching exercises' }));
    await userEvent.click(screen.getByRole('button', { name: 'Hide selected' }));

    expect(confirm).toHaveBeenCalledWith(expect.stringContaining('409 exercises'));
    await waitFor(() =>
      expect(api.posts).toEqual([
        { path: '/api/admin/exercises/hide-matching', body: { equipment: 'Barbell', missing: 'video' } },
      ]),
    );
    await waitFor(() => expect(screen.queryByText(/selected/)).toBeNull());
  });

  it('keeps "all matching" across pages, and unticking a row drops back to this page', async () => {
    fakeApi({ exercises: threeExercises(), totalItems: 409 });
    renderApp();
    await screen.findByText('Alpha Curl');

    await userEvent.click(screen.getByRole('checkbox', { name: 'Select all on this page' }));
    await userEvent.click(screen.getByRole('button', { name: 'Select all 409 matching exercises' }));
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(await screen.findByText('All 409 matching selected')).toBeInTheDocument();

    await userEvent.click(within(rowOf('Alpha Curl')).getByRole('checkbox'));
    expect(screen.getByText('2 selected')).toBeInTheDocument();
  });

  it('clears the selection with Clear and when the filters change (Criterion 2)', async () => {
    fakeApi({ exercises: threeExercises() });
    renderApp();
    await screen.findByText('Alpha Curl');

    await userEvent.click(within(rowOf('Alpha Curl')).getByRole('checkbox'));
    await userEvent.click(screen.getByRole('button', { name: 'Clear selection' }));
    expect(screen.queryByText(/selected/)).toBeNull();

    await userEvent.click(within(rowOf('Alpha Curl')).getByRole('checkbox'));
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Equipment' }), 'Barbell');
    expect(screen.queryByText(/selected/)).toBeNull();
  });
});
