import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ADMIN_KEY, exercise, fakeApi } from '@/test/fakeApi';
import { renderApp } from '@/test/renderApp';

const golf = () =>
  exercise({
    id: 'golf',
    name: 'Golf Lunge',
    bodyParts: ['Thighs'],
    equipments: ['Dumbbell'],
    exerciseType: 'weight_reps',
    targetMuscles: ['Quadriceps'],
    synergistMuscles: ['Gluteus Maximus'],
    imageUrl: 'https://example.com/golf.png',
    videoUrl: 'https://example.com/golf.mp4',
    editedFields: ['name'],
  });

async function openGolf() {
  renderApp();
  await userEvent.click(await screen.findByRole('link', { name: 'Golf Lunge' }));
  return screen.findByRole('heading', { name: 'Edit exercise' });
}

describe('Edit an exercise (Story 13-03)', () => {
  beforeEach(() => {
    sessionStorage.setItem('thryve.adminKey.local', ADMIN_KEY);
    window.history.pushState({}, '', '/');
  });
  afterEach(() => vi.unstubAllGlobals());

  it('opens from the table with every field filled in (Criterion 1)', async () => {
    fakeApi({ exercises: [golf()] });
    await openGolf();

    expect(screen.getByLabelText('Name')).toHaveValue('Golf Lunge');
    expect(within(screen.getByRole('group', { name: 'Body parts' })).getByRole('checkbox', { name: 'Thighs' })).toBeChecked();
    expect(within(screen.getByRole('group', { name: 'Equipment' })).getByRole('checkbox', { name: 'Dumbbell' })).toBeChecked();
    expect(screen.getByLabelText('Exercise type')).toHaveValue('weight_reps');
    expect(screen.getByRole('option', { name: 'Quadriceps', selected: true })).toBeInTheDocument();
    expect(screen.getByLabelText('Image URL')).toHaveValue('https://example.com/golf.png');
    expect(screen.getByLabelText('Video URL')).toHaveValue('https://example.com/golf.mp4');
  });

  it('previews the image and video from the current URLs (Criterion 2)', async () => {
    fakeApi({ exercises: [golf()] });
    await openGolf();

    expect(screen.getByRole('img', { name: 'Image preview' })).toHaveAttribute('src', 'https://example.com/golf.png');
    expect(screen.getByLabelText('Video preview')).toHaveAttribute('src', 'https://example.com/golf.mp4');

    await userEvent.clear(screen.getByLabelText('Image URL'));
    expect(screen.queryByRole('img', { name: 'Image preview' })).toBeNull();
  });

  it('marks hand-edited fields (Criterion 6)', async () => {
    fakeApi({ exercises: [golf()] });
    await openGolf();
    expect(screen.getAllByText('Edited')).toHaveLength(1);
  });

  it('sends only the changed fields and confirms the save', async () => {
    const api = fakeApi({ exercises: [golf()] });
    await openGolf();

    await userEvent.clear(screen.getByLabelText('Name'));
    await userEvent.type(screen.getByLabelText('Name'), 'Golf Reverse Lunge');
    await userEvent.click(within(screen.getByRole('group', { name: 'Body parts' })).getByRole('checkbox', { name: 'Hips' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Saved');
    expect(api.patches).toEqual([{ id: 'golf', body: { name: 'Golf Reverse Lunge', bodyParts: ['Thighs', 'Hips'] } }]);
    expect(screen.getAllByText('Edited')).toHaveLength(2);
  });

  it('clears a URL by sending it empty (Criterion 3)', async () => {
    const api = fakeApi({ exercises: [golf()] });
    await openGolf();

    await userEvent.clear(screen.getByLabelText('Video URL'));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(api.patches).toEqual([{ id: 'golf', body: { videoUrl: '' } }]));
  });

  it("shows the server's media-check error on the field (Criterion 3)", async () => {
    fakeApi({ exercises: [golf()] });
    await openGolf();

    await userEvent.clear(screen.getByLabelText('Image URL'));
    await userEvent.type(screen.getByLabelText('Image URL'), 'https://example.com/bad.html');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Not an image (got text/html)')).toBeInTheDocument();
    expect(screen.getByLabelText('Image URL')).toHaveAttribute('aria-invalid', 'true');
  });

  it('requires a name and at least one body part (Criterion 4)', async () => {
    const api = fakeApi({ exercises: [golf()] });
    await openGolf();

    await userEvent.clear(screen.getByLabelText('Name'));
    await userEvent.click(within(screen.getByRole('group', { name: 'Body parts' })).getByRole('checkbox', { name: 'Thighs' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(screen.getByText('Name is required')).toBeInTheDocument();
    expect(screen.getByText('Pick at least one body part')).toBeInTheDocument();
    expect(api.patches).toEqual([]);
  });

  it('goes back to the list', async () => {
    fakeApi({ exercises: [golf()] });
    await openGolf();
    await userEvent.click(screen.getByRole('link', { name: '← All exercises' }));
    expect(await screen.findByRole('heading', { name: 'Exercises' })).toBeInTheDocument();
  });
});
