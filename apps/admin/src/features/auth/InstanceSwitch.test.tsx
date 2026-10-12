import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ADMIN_KEY, fakeApi } from '@/test/fakeApi';
import { renderApp } from '@/test/renderApp';

/** The admin can work against the local backend or production, picked on the
 * login page and switchable from the nav. Each instance has its own key. */
describe('Instance switch', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('offers Local and Production on the login page, Local by default', () => {
    fakeApi();
    renderApp();
    const group = screen.getByRole('radiogroup', { name: 'Instance' });
    expect(within(group).getByRole('radio', { name: 'Local' })).toBeChecked();
    expect(within(group).getByRole('radio', { name: 'Production' })).not.toBeChecked();
  });

  it('signs in to production through the production proxy and keeps that key separate', async () => {
    const api = fakeApi();
    renderApp();

    await userEvent.click(screen.getByRole('radio', { name: 'Production' }));
    await userEvent.type(screen.getByLabelText('Admin key'), ADMIN_KEY);
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('heading', { name: 'Exercises' })).toBeInTheDocument();
    expect(api.instances.every((i) => i === 'production')).toBe(true);
    expect(sessionStorage.getItem('thryve.adminKey.production')).toBe(ADMIN_KEY);
    expect(sessionStorage.getItem('thryve.adminKey.local')).toBeNull();
  });

  it('shows a production warning banner while working on production', async () => {
    sessionStorage.setItem('thryve.adminInstance', 'production');
    sessionStorage.setItem('thryve.adminKey.production', ADMIN_KEY);
    fakeApi();
    renderApp();

    expect(await screen.findByRole('note')).toHaveTextContent('Production — changes go to the live app');
  });

  it('shows no banner on local', async () => {
    sessionStorage.setItem('thryve.adminKey.local', ADMIN_KEY);
    fakeApi();
    renderApp();

    await screen.findByRole('heading', { name: 'Exercises' });
    expect(screen.queryByRole('note')).not.toBeInTheDocument();
  });

  it('switching to an instance with no key opens its login, keeping the other key', async () => {
    sessionStorage.setItem('thryve.adminKey.local', ADMIN_KEY);
    fakeApi();
    renderApp();

    await userEvent.selectOptions(await screen.findByRole('combobox', { name: 'Instance' }), 'production');

    expect(screen.getByRole('radio', { name: 'Production' })).toBeChecked();
    expect(screen.getByLabelText('Admin key')).toBeInTheDocument();
    expect(sessionStorage.getItem('thryve.adminKey.local')).toBe(ADMIN_KEY);
  });

  it('switching to an instance already signed in reloads its data without a login', async () => {
    sessionStorage.setItem('thryve.adminKey.local', ADMIN_KEY);
    sessionStorage.setItem('thryve.adminKey.production', ADMIN_KEY);
    const api = fakeApi();
    renderApp();

    await screen.findByRole('heading', { name: 'Exercises' });
    expect(api.instances).not.toContain('production');

    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Instance' }), 'production');

    expect(await screen.findByRole('note')).toBeInTheDocument();
    await vi.waitFor(() => expect(api.instances).toContain('production'));
    expect(screen.queryByLabelText('Admin key')).not.toBeInTheDocument();
  });

  it('says so when the chosen instance has no admin API yet', async () => {
    fakeApi({ noAdminApi: true });
    renderApp();

    await userEvent.click(screen.getByRole('radio', { name: 'Production' }));
    await userEvent.type(screen.getByLabelText('Admin key'), ADMIN_KEY);
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Production doesn't have the admin API yet — deploy the backend first.",
    );
  });

  it('signing out clears only the current instance key', async () => {
    sessionStorage.setItem('thryve.adminInstance', 'production');
    sessionStorage.setItem('thryve.adminKey.production', ADMIN_KEY);
    sessionStorage.setItem('thryve.adminKey.local', ADMIN_KEY);
    fakeApi();
    renderApp();

    await userEvent.click(await screen.findByRole('button', { name: 'Sign out' }));

    expect(sessionStorage.getItem('thryve.adminKey.production')).toBeNull();
    expect(sessionStorage.getItem('thryve.adminKey.local')).toBe(ADMIN_KEY);
  });
});
