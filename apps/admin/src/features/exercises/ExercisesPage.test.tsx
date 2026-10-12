import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ADMIN_KEY, exercise, fakeApi } from '@/test/fakeApi';
import { renderApp } from '@/test/renderApp';

describe('Exercise browser (Story 13-02)', () => {
  beforeEach(() => sessionStorage.setItem('thryve.adminKey.local', ADMIN_KEY));
  afterEach(() => vi.unstubAllGlobals());

  it('lists exercises with thumbnail, video badge, body parts and equipment (Criterion 3)', async () => {
    fakeApi({
      exercises: [
        exercise({ name: 'Alpha Curl' }),
        exercise({ name: 'Bravo Press', bodyParts: ['Chest'], equipments: ['Barbell'], videoUrl: undefined }),
      ],
    });
    renderApp();

    const alpha = (await screen.findByText('Alpha Curl')).closest('tr') as HTMLElement;
    expect(within(alpha).getByRole('img', { name: 'Alpha Curl' })).toHaveAttribute('src', 'https://example.com/a.png');
    expect(within(alpha).getByText('Video')).toBeInTheDocument();

    const bravo = screen.getByText('Bravo Press').closest('tr') as HTMLElement;
    expect(within(bravo).getByText('Chest')).toBeInTheDocument();
    expect(within(bravo).getByText('Barbell')).toBeInTheDocument();
    expect(within(bravo).getByText('No video')).toBeInTheDocument();
  });

  it('shows a placeholder for a missing image', async () => {
    fakeApi({ exercises: [exercise({ name: 'Charlie Row', imageUrl: undefined })] });
    renderApp();

    const row = (await screen.findByText('Charlie Row')).closest('tr') as HTMLElement;
    expect(within(row).queryByRole('img')).toBeNull();
    expect(within(row).getByText('No image')).toBeInTheDocument();
  });

  it('shows a count on each Missing option and filters by it (Criterion 5)', async () => {
    const api = fakeApi({ stats: { total: 5125, missingImage: 320, missingVideo: 2131, missingBoth: 271 } });
    renderApp();

    expect(await screen.findByRole('button', { name: /All\s*5,125/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Missing image\s*320/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Missing both\s*271/ })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Missing video\s*2,131/ }));

    await waitFor(() => expect(api.lastQuery('/api/admin/exercises').get('missing')).toBe('video'));
    expect(screen.getByRole('button', { name: /Missing video/ })).toHaveAttribute('aria-pressed', 'true');
  });

  it('combines search and body part, for both the list and the counts (Criterion 4)', async () => {
    const api = fakeApi();
    renderApp();
    await screen.findByText('Alpha Curl');

    await userEvent.type(screen.getByRole('searchbox', { name: 'Search by name' }), 'curl');
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Body part' }), 'Biceps');

    await waitFor(() => {
      const list = api.lastQuery('/api/admin/exercises');
      expect(list.get('search')).toBe('curl');
      expect(list.get('bodyPart')).toBe('Biceps');
    });
    const stats = api.lastQuery('/api/admin/exercises/stats');
    expect(stats.get('search')).toBe('curl');
    expect(stats.get('bodyPart')).toBe('Biceps');
  });

  it('excludes hidden exercises unless Show hidden is on, and marks them (Criterion 6)', async () => {
    const api = fakeApi({ exercises: [exercise({ name: 'Echo Curl', hidden: true }), exercise({ name: 'Foxtrot Curl', source: 'custom' })] });
    renderApp();
    await screen.findByText('Echo Curl');
    expect(api.lastQuery('/api/admin/exercises').get('includeHidden')).toBeNull();

    await userEvent.click(screen.getByRole('checkbox', { name: 'Show hidden' }));

    await waitFor(() => expect(api.lastQuery('/api/admin/exercises').get('includeHidden')).toBe('true'));
    expect(api.lastQuery('/api/admin/exercises/stats').get('includeHidden')).toBe('true');
    const echo = screen.getByText('Echo Curl').closest('tr') as HTMLElement;
    expect(within(echo).getByText('Hidden')).toBeInTheDocument();
    const foxtrot = screen.getByText('Foxtrot Curl').closest('tr') as HTMLElement;
    expect(within(foxtrot).getByText('Custom')).toBeInTheDocument();
  });

  it('shows an empty state when nothing matches', async () => {
    fakeApi({ exercises: [] });
    renderApp();
    expect(await screen.findByText('No exercises match')).toBeInTheDocument();
  });
});
