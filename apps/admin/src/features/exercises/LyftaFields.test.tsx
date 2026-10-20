import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ADMIN_KEY, exercise, fakeApi } from '@/test/fakeApi';
import { renderApp } from '@/test/renderApp';

const press = () =>
  exercise({
    id: 'press',
    name: 'Papa Press',
    imageUrl: 'https://lyfta.example/new.png',
    videoUrl: 'https://lyfta.example/new.mp4',
    legacyImageUrl: 'https://old.example/press.png',
    legacyVideoUrl: 'https://old.example/press.mp4',
    instructions: ['Lie on the bench.', 'Press the bar up.'],
    tips: ['Keep your feet flat.'],
    overview: 'A classic chest press.',
    lyftaId: '2',
  });

async function openPress() {
  renderApp();
  await userEvent.click(await screen.findByRole('link', { name: 'Papa Press' }));
  return screen.findByRole('heading', { name: 'Edit exercise' });
}

describe("Instructions, tips and legacy media (Story 16-04)", () => {
  beforeEach(() => {
    sessionStorage.setItem('thryve.adminKey.local', ADMIN_KEY);
    window.history.pushState({}, '', '/');
  });
  afterEach(() => vi.unstubAllGlobals());

  it('shows the overview, instructions and tips, one per line', async () => {
    fakeApi({ exercises: [press()] });
    await openPress();

    expect(screen.getByLabelText('Overview')).toHaveValue('A classic chest press.');
    expect(screen.getByLabelText('Instructions (one step per line)')).toHaveValue('Lie on the bench.\nPress the bar up.');
    expect(screen.getByLabelText('Tips (one per line)')).toHaveValue('Keep your feet flat.');
  });

  it('saves edited instructions as a list, without blank lines', async () => {
    const api = fakeApi({ exercises: [press()] });
    await openPress();

    const instructions = screen.getByLabelText('Instructions (one step per line)');
    await userEvent.clear(instructions);
    await userEvent.type(instructions, 'Lie down.{enter}{enter}Press.{enter}');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Saved');
    expect(api.patches).toEqual([{ id: 'press', body: { instructions: ['Lie down.', 'Press.'] } }]);
  });

  it("doesn't count trailing blank lines as a change", async () => {
    const api = fakeApi({ exercises: [press()] });
    await openPress();

    await userEvent.type(screen.getByLabelText('Tips (one per line)'), '{enter}');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(api.patches).toEqual([]);
  });

  it('switches the image and video back to the previous URLs', async () => {
    const api = fakeApi({ exercises: [press()] });
    await openPress();

    expect(screen.getByText('https://old.example/press.png')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Use previous image' }));
    await userEvent.click(screen.getByRole('button', { name: 'Use previous video' }));
    expect(screen.getByLabelText('Image URL')).toHaveValue('https://old.example/press.png');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(api.patches).toEqual([
      { id: 'press', body: { imageUrl: 'https://old.example/press.png', videoUrl: 'https://old.example/press.mp4' } },
    ]);
    // Already in use: nothing to switch back to.
    expect(await screen.findByRole('status')).toHaveTextContent('Saved');
    expect(screen.queryByRole('button', { name: 'Use previous image' })).toBeNull();
  });

  it('shows no previous-media option when there is none', async () => {
    fakeApi({ exercises: [exercise({ id: 'q', name: 'Quebec Squat' })] });
    renderApp();
    await userEvent.click(await screen.findByRole('link', { name: 'Quebec Squat' }));
    await screen.findByRole('heading', { name: 'Edit exercise' });

    expect(screen.queryByRole('button', { name: /Use previous/ })).toBeNull();
  });

  it("says why the catalog hid an exercise", async () => {
    fakeApi({ exercises: [{ ...press(), hidden: true, hiddenReason: 'female-variant' }] });
    renderApp();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Show hidden' }));
    await userEvent.click(await screen.findByRole('link', { name: 'Papa Press' }));
    await screen.findByRole('heading', { name: 'Edit exercise' });

    expect(screen.getByText('Hidden: female variant')).toBeInTheDocument();
  });
});
