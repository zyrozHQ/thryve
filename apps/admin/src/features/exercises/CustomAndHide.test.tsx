import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ADMIN_KEY, exercise, fakeApi } from '@/test/fakeApi';
import { renderApp } from '@/test/renderApp';

describe('Custom exercises and hide/unhide (Story 13-04)', () => {
  beforeEach(() => {
    sessionStorage.setItem('thryve.adminKey.local', ADMIN_KEY);
    window.history.pushState({}, '', '/');
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('creates a custom exercise from the edit form (Criteria 1, 2)', async () => {
    const api = fakeApi({ exercises: [exercise({ id: 'a', name: 'Alpha Curl' })] });
    renderApp();

    await userEvent.click(await screen.findByRole('link', { name: 'New exercise' }));
    expect(await screen.findByRole('heading', { name: 'New exercise' })).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Name'), 'India Custom Plank');
    await userEvent.click(within(screen.getByRole('group', { name: 'Body parts' })).getByRole('checkbox', { name: 'Waist' }));
    await userEvent.selectOptions(screen.getByLabelText('Exercise type'), 'duration');
    await userEvent.click(screen.getByRole('button', { name: 'Create' }));

    expect(await screen.findByRole('heading', { name: 'Edit exercise' })).toBeInTheDocument();
    expect(api.posts).toEqual([
      { path: '/api/admin/exercises', body: { name: 'India Custom Plank', bodyParts: ['Waist'], exerciseType: 'duration' } },
    ]);
    expect(screen.getByText('Custom')).toBeInTheDocument();
  });

  it('requires a name and a body part to create', async () => {
    const api = fakeApi();
    window.history.pushState({}, '', '/exercises/new');
    renderApp();

    await userEvent.click(await screen.findByRole('button', { name: 'Create' }));

    expect(screen.getByText('Name is required')).toBeInTheDocument();
    expect(screen.getByText('Pick at least one body part')).toBeInTheDocument();
    expect(api.posts).toEqual([]);
  });

  it('hides an exercise after confirmation (Criterion 3)', async () => {
    const api = fakeApi({ exercises: [exercise({ id: 'j', name: 'Juliet Deadlift' })] });
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    window.history.pushState({}, '', '/exercises/j');
    renderApp();

    await userEvent.click(await screen.findByRole('button', { name: 'Hide' }));

    expect(confirm).toHaveBeenCalledWith(expect.stringContaining('Juliet Deadlift'));
    await waitFor(() => expect(api.posts.map((p) => p.path)).toEqual(['/api/admin/exercises/j/hide']));
    expect(await screen.findByRole('button', { name: 'Unhide' })).toBeInTheDocument();
    expect(screen.getByText('Hidden')).toBeInTheDocument();
  });

  it("doesn't hide when the confirmation is cancelled", async () => {
    const api = fakeApi({ exercises: [exercise({ id: 'j', name: 'Juliet Deadlift' })] });
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    window.history.pushState({}, '', '/exercises/j');
    renderApp();

    await userEvent.click(await screen.findByRole('button', { name: 'Hide' }));

    expect(api.posts).toEqual([]);
  });

  it('unhides from the edit page (Criterion 5)', async () => {
    const api = fakeApi({ exercises: [exercise({ id: 'e', name: 'Echo Curl', hidden: true })] });
    window.history.pushState({}, '', '/exercises/e');
    renderApp();

    await userEvent.click(await screen.findByRole('button', { name: 'Unhide' }));

    await waitFor(() => expect(api.posts.map((p) => p.path)).toEqual(['/api/admin/exercises/e/unhide']));
    expect(await screen.findByRole('button', { name: 'Hide' })).toBeInTheDocument();
  });

  it('unhides straight from a hidden row in the table (Criterion 5)', async () => {
    const api = fakeApi({ exercises: [exercise({ id: 'e', name: 'Echo Curl', hidden: true })] });
    renderApp();

    const row = (await screen.findByText('Echo Curl')).closest('tr') as HTMLElement;
    await userEvent.click(within(row).getByRole('button', { name: 'Unhide' }));

    await waitFor(() => expect(api.posts.map((p) => p.path)).toEqual(['/api/admin/exercises/e/unhide']));
  });
});
