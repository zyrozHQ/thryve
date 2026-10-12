import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ADMIN_KEY, fakeApi, type FakeSuggestion } from '@/test/fakeApi';
import { renderApp } from '@/test/renderApp';

const suggestion = (overrides: Partial<FakeSuggestion>): FakeSuggestion => ({
  id: 's1',
  exerciseId: 'ex1',
  exerciseName: 'Mike Pulldown',
  field: 'image',
  url: 'https://cdn.example.com/mike.png',
  status: 'pending',
  checkedAt: '2026-10-08T10:00:00.000Z',
  ...overrides,
});

const rowOf = (name: string) => screen.getByText(name).closest('li') as HTMLElement;

async function openPage() {
  renderApp();
  await userEvent.click(await screen.findByRole('link', { name: 'Media suggestions' }));
  await screen.findByRole('heading', { name: 'Media suggestions' });
}

describe('Review media suggestions (Story 13-07)', () => {
  beforeEach(() => {
    sessionStorage.setItem('thryve.adminKey.local', ADMIN_KEY);
    window.history.pushState({}, '', '/');
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('lists pending suggestions with name, field, URL, preview and a count (Criterion 1)', async () => {
    fakeApi({
      suggestions: [
        suggestion({}),
        suggestion({ id: 's2', exerciseName: 'November Row', field: 'video', url: 'https://cdn.example.com/row.mp4', currentUrl: 'https://x/old.mp4' }),
      ],
    });
    await openPage();

    expect(await screen.findByText('2 pending')).toBeInTheDocument();
    const mike = rowOf('Mike Pulldown');
    expect(within(mike).getByText('Image')).toBeInTheDocument();
    expect(within(mike).getByText('https://cdn.example.com/mike.png')).toBeInTheDocument();
    expect(within(mike).getByRole('img', { name: 'Suggested image for Mike Pulldown' })).toHaveAttribute('src', 'https://cdn.example.com/mike.png');

    const row = rowOf('November Row');
    expect(within(row).getByText('Video')).toBeInTheDocument();
    expect(within(row).getByLabelText('Suggested video for November Row')).toHaveAttribute('src', 'https://cdn.example.com/row.mp4');
    expect(within(row).getByText('Current: https://x/old.mp4')).toBeInTheDocument();
  });

  it('approves a suggestion (Criterion 2)', async () => {
    const api = fakeApi({ suggestions: [suggestion({})] });
    await openPage();

    await userEvent.click(within(await screen.findByRole('listitem')).getByRole('button', { name: 'Approve' }));

    await waitFor(() => expect(api.posts).toEqual([{ path: '/api/admin/media-suggestions/s1/approve', body: {} }]));
    expect(await screen.findByText('No pending suggestions')).toBeInTheDocument();
  });

  it('rejects a suggestion (Criterion 3)', async () => {
    const api = fakeApi({ suggestions: [suggestion({})] });
    await openPage();

    await userEvent.click(within(await screen.findByRole('listitem')).getByRole('button', { name: 'Reject' }));

    await waitFor(() => expect(api.posts.map((p) => p.path)).toEqual(['/api/admin/media-suggestions/s1/reject']));
    expect(await screen.findByText('No pending suggestions')).toBeInTheDocument();
  });

  it('approves everything on the page after a confirmation, with a summary (Criterion 4)', async () => {
    const api = fakeApi({
      suggestions: [suggestion({}), suggestion({ id: 's2', exerciseName: 'November Row', currentUrl: 'https://x/current.png' })],
    });
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    await openPage();
    await screen.findByText('2 pending');

    await userEvent.click(screen.getByRole('button', { name: 'Approve all on this page' }));

    expect(confirm).toHaveBeenCalled();
    await waitFor(() =>
      expect(api.posts).toEqual([{ path: '/api/admin/media-suggestions/approve-batch', body: { ids: ['s1', 's2'] } }]),
    );
    expect(await screen.findByRole('status')).toHaveTextContent('Approved 1 · 1 failed');
    expect(await screen.findByText('1 pending')).toBeInTheDocument();
  });

  it("doesn't approve all when the confirmation is cancelled", async () => {
    const api = fakeApi({ suggestions: [suggestion({})] });
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    await openPage();
    await screen.findByText('1 pending');

    await userEvent.click(screen.getByRole('button', { name: 'Approve all on this page' }));
    expect(api.posts).toEqual([]);
  });

  it('shows a re-check failure on the row and keeps it pending (Criterion 5)', async () => {
    fakeApi({ suggestions: [suggestion({ url: 'https://cdn.example.com/bad.png' })] });
    await openPage();

    const row = await screen.findByRole('listitem');
    await userEvent.click(within(row).getByRole('button', { name: 'Approve' }));

    expect(await within(row).findByRole('alert')).toHaveTextContent('Not an image (got text/html)');
    expect(screen.getByText('1 pending')).toBeInTheDocument();
  });

  it('asks before replacing a filled field, then approves with replace (Criterion 6)', async () => {
    const api = fakeApi({ suggestions: [suggestion({ currentUrl: 'https://x/current.png' })] });
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    await openPage();

    await userEvent.click(within(await screen.findByRole('listitem')).getByRole('button', { name: 'Approve' }));

    await waitFor(() =>
      expect(api.posts).toEqual([
        { path: '/api/admin/media-suggestions/s1/approve', body: {} },
        { path: '/api/admin/media-suggestions/s1/approve', body: { replace: true } },
      ]),
    );
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining('Replace the current URL?'));
    expect(await screen.findByText('No pending suggestions')).toBeInTheDocument();
  });

  it('keeps the current value when replacing is declined', async () => {
    const api = fakeApi({ suggestions: [suggestion({ currentUrl: 'https://x/current.png' })] });
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    await openPage();

    await userEvent.click(within(await screen.findByRole('listitem')).getByRole('button', { name: 'Approve' }));

    await waitFor(() => expect(api.posts).toHaveLength(1));
    expect(screen.getByText('1 pending')).toBeInTheDocument();
  });
});
