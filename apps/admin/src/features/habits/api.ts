import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiDelete, apiGet, apiPatch, apiPost } from '@/core/api/client';
import type { Habit, HabitHistoryDay, HabitInput } from './types';

/** Story 19-02 — the app's own habit endpoints (the admin key opens them). */
export function useHabits() {
  return useQuery({ queryKey: ['habits'], queryFn: async () => (await apiGet<Habit[]>('/habits')).data });
}

export function useHabitHistory(id: string) {
  return useQuery({
    queryKey: ['habits', id, 'history'],
    queryFn: async () => (await apiGet<HabitHistoryDay[]>(`/habits/${id}/history`, { query: { days: 7 } })).data,
  });
}

export function useSaveHabit() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, input }: { id?: string; input: HabitInput }) =>
      id ? (await apiPatch<Habit>(`/habits/${id}`, input)).data : (await apiPost<Habit>('/habits', input)).data,
    onSuccess: () => client.invalidateQueries({ queryKey: ['habits'] }),
  });
}

export function useDeleteHabit() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => apiDelete(`/habits/${id}`),
    onSuccess: () => client.invalidateQueries({ queryKey: ['habits'] }),
  });
}
