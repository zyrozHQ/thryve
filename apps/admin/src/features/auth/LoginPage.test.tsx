import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ADMIN_KEY, fakeApi } from '@/test/fakeApi';
import { renderApp } from '@/test/renderApp';

describe('Login (Story 13-02, Criterion 2)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('shows the login page when no key is stored', () => {
    fakeApi();
    renderApp();
    expect(screen.getByRole('heading', { name: 'Thryve Admin' })).toBeInTheDocument();
    expect(screen.getByLabelText('Admin key')).toBeInTheDocument();
  });

  it('checks the key with /admin/ping and shows an error for a wrong one', async () => {
    const api = fakeApi();
    renderApp();

    await userEvent.type(screen.getByLabelText('Admin key'), 'not-the-key');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent("That admin key isn't right.");
    expect(api.calls.map((u) => u.pathname)).toEqual(['/api/admin/ping']);
    expect(sessionStorage.getItem('thryve.adminKey.local')).toBeNull();
  });

  it('opens the exercise browser with the right key and keeps it in sessionStorage only', async () => {
    fakeApi();
    renderApp();

    await userEvent.type(screen.getByLabelText('Admin key'), ADMIN_KEY);
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('heading', { name: 'Exercises' })).toBeInTheDocument();
    expect(sessionStorage.getItem('thryve.adminKey.local')).toBe(ADMIN_KEY);
    expect(localStorage.length).toBe(0);
  });

  it('signs out, clearing the key', async () => {
    sessionStorage.setItem('thryve.adminKey.local', ADMIN_KEY);
    fakeApi();
    renderApp();

    await userEvent.click(await screen.findByRole('button', { name: 'Sign out' }));

    expect(screen.getByLabelText('Admin key')).toBeInTheDocument();
    expect(sessionStorage.getItem('thryve.adminKey.local')).toBeNull();
  });

  it('returns to login when the API answers 401', async () => {
    sessionStorage.setItem('thryve.adminKey.local', ADMIN_KEY);
    fakeApi({ revoked: true });
    renderApp();

    await waitFor(() => expect(screen.getByLabelText('Admin key')).toBeInTheDocument());
    expect(sessionStorage.getItem('thryve.adminKey.local')).toBeNull();
  });
});
