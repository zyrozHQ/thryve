import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { TodayWorkoutExercise } from '@/core/api/types';
import { apiKeyStore } from '@/core/storage';
import { SessionDetailScreen } from '@/features/settings/SessionDetailScreen';
import { CompletionScreen } from '@/features/workout/CompletionScreen';
import { DayWorkoutScreen } from '@/features/workout/DayWorkoutScreen';
import { mockApi, renderWithProviders } from '@/test/mockApi';

// Story 20-01 — skip an exercise with a required reason.
const exercise = (overrides: Partial<TodayWorkoutExercise> = {}): TodayWorkoutExercise => ({
  id: 'p1',
  exerciseId: 'squat',
  name: 'Barbell Full Squat',
  sets: 3,
  reps: 8,
  weight: null,
  isDone: false,
  status: 'open',
  skipReason: null,
  ...overrides,
});

const twoOpen = () => [exercise(), exercise({ id: 'p2', exerciseId: 'rdl', name: 'Barbell Romanian Deadlift' })];

describe('Skip an exercise (20-01)', () => {
  beforeEach(() => apiKeyStore.set('k'));

  it('needs a reason, skips the exercise and unlocks Complete once the rest is done', async () => {
    const calls = mockApi({
      'GET /workout-sessions/today': { data: { day: 'fri', isRestDay: false, exercises: twoOpen(), selfieUrl: null } },
      'PUT /workout-sessions/today/exercises/squat/skip': (call) => ({
        data: exercise({ status: 'skipped', skipReason: (call.body as { reason: string }).reason }),
      }),
      'PATCH /workout-sessions/today/exercises/rdl': { data: exercise({ id: 'p2', exerciseId: 'rdl', name: 'Barbell Romanian Deadlift', isDone: true, status: 'done' }) },
    });
    renderWithProviders(<DayWorkoutScreen />);

    const complete = await screen.findByRole('button', { name: 'COMPLETE WORKOUT' });
    expect(complete).toBeDisabled();

    await userEvent.click(screen.getByRole('button', { name: 'Skip Barbell Full Squat' }));
    const sheet = screen.getByRole('dialog', { name: 'Skip Barbell Full Squat' });
    const save = within(sheet).getByRole('button', { name: 'Skip exercise' });
    expect(save).toBeDisabled();

    await userEvent.type(within(sheet).getByRole('textbox', { name: 'Reason' }), '   ');
    expect(save).toBeDisabled();
    await userEvent.type(within(sheet).getByRole('textbox', { name: 'Reason' }), 'knee sore');
    await userEvent.click(save);

    await waitFor(() => expect(calls.find((c) => c.method === 'PUT')?.body).toEqual({ reason: 'knee sore' }));
    expect(await screen.findByText('knee sore')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Barbell Full Squat skipped — change' })).toBeInTheDocument();
    expect(complete).toBeDisabled();

    await userEvent.click(screen.getByRole('button', { name: 'Mark Barbell Romanian Deadlift done' }));
    await waitFor(() => expect(complete).toBeEnabled());
  });

  it('undoes a skip from the SKIPPED pill', async () => {
    const calls = mockApi({
      'GET /workout-sessions/today': {
        data: { day: 'fri', isRestDay: false, exercises: [exercise({ status: 'skipped', skipReason: 'knee sore' })], selfieUrl: null },
      },
      'DELETE /workout-sessions/today/exercises/squat/skip': { data: exercise() },
    });
    renderWithProviders(<DayWorkoutScreen />);

    await userEvent.click(await screen.findByRole('button', { name: 'Barbell Full Squat skipped — change' }));
    await userEvent.click(screen.getByRole('button', { name: 'Undo skip' }));

    await waitFor(() => expect(calls.some((c) => c.method === 'DELETE' && c.path === '/workout-sessions/today/exercises/squat/skip')).toBe(true));
    expect(await screen.findByRole('button', { name: 'Skip Barbell Full Squat' })).toBeInTheDocument();
    expect(screen.queryByText('knee sore')).not.toBeInTheDocument();
  });

  it('edits the reason of a skipped exercise', async () => {
    const calls = mockApi({
      'GET /workout-sessions/today': {
        data: { day: 'fri', isRestDay: false, exercises: [exercise({ status: 'skipped', skipReason: 'knee sore' })], selfieUrl: null },
      },
      'PUT /workout-sessions/today/exercises/squat/skip': (call) => ({
        data: exercise({ status: 'skipped', skipReason: (call.body as { reason: string }).reason }),
      }),
    });
    renderWithProviders(<DayWorkoutScreen />);

    await userEvent.click(await screen.findByRole('button', { name: 'Barbell Full Squat skipped — change' }));
    await userEvent.click(screen.getByRole('button', { name: 'Edit reason' }));
    const box = within(screen.getByRole('dialog', { name: 'Skip Barbell Full Squat' })).getByRole('textbox', { name: 'Reason' });
    expect(box).toHaveValue('knee sore');
    await userEvent.clear(box);
    await userEvent.type(box, 'no time');
    await userEvent.click(screen.getByRole('button', { name: 'Skip exercise' }));

    await waitFor(() => expect(calls.find((c) => c.method === 'PUT')?.body).toEqual({ reason: 'no time' }));
    expect(await screen.findByText('no time')).toBeInTheDocument();
  });

  it('shows SKIPPED with its reason on a past day', async () => {
    mockApi({
      'GET /workout-sessions/day/2026-11-30': {
        data: {
          day: 'mon',
          isRestDay: false,
          selfieUrl: null,
          exercises: [
            exercise({ isDone: true, status: 'done' }),
            exercise({ id: 'p2', exerciseId: 'rdl', name: 'Barbell Romanian Deadlift', status: 'skipped', skipReason: 'gym closed early' }),
            exercise({ id: 'p3', exerciseId: 'calf', name: 'Lever Standing Calf Raise' }),
          ],
        },
      },
    });
    renderWithProviders(<DayWorkoutScreen />, { path: '/workout/day/:date', route: '/workout/day/2026-11-30' });

    expect(await screen.findByText('gym closed early')).toBeInTheDocument();
    expect(screen.getByText('DONE')).toBeInTheDocument();
    expect(screen.getByText('SKIPPED')).toBeInTheDocument();
    expect(screen.getByText('NOT DONE')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Skip / })).not.toBeInTheDocument();
  });

  it('lists skipped exercises with reasons in the Workout Diary', async () => {
    mockApi({
      'GET /workout-sessions/s1': {
        data: {
          id: 's1',
          name: 'Tuesday Workout',
          category: 'STRENGTH',
          date: '2026-12-01',
          time: '08:40',
          exerciseCount: 6,
          skippedCount: 1,
          skipped: [{ exerciseId: 'rdl', name: 'Barbell Romanian Deadlift', reason: 'lower back tight' }],
          selfieUrl: null,
        },
      },
    });
    renderWithProviders(<SessionDetailScreen />, { path: '/diary/:id', route: '/diary/s1' });

    expect(await screen.findByText('Barbell Romanian Deadlift')).toBeInTheDocument();
    expect(screen.getByText('lower back tight')).toBeInTheDocument();
    expect(screen.getByText('SKIPPED')).toBeInTheDocument();
  });

  it('shows done and skipped counts on the completion summary', () => {
    renderWithProviders(<CompletionScreen />, {
      path: '/workout/complete',
      route: '/workout/complete',
      state: { exerciseCount: 6, skippedCount: 2, selfieUrl: null },
    });
    expect(screen.getByText('4 done · 2 skipped')).toBeInTheDocument();
  });
});
