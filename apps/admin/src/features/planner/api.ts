import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiDelete, apiGet, apiPatch, apiPost } from '@/core/api/client';
import type { DayKey, PlannerDay, PlannerEntry, PlannerEntryUpdate } from './types';

/** Story 13-05 — the app's own Planner endpoints (the admin key opens them). */
export function usePlannerDay(day: DayKey) {
  return useQuery({
    queryKey: ['planner', day],
    queryFn: async () => (await apiGet<PlannerDay>(`/planner/${day}`)).data,
  });
}

/** Every change reloads the day, so the column always matches the server —
 * even when the phone changed it meanwhile (that's what a 409 means). */
function usePlannerMutation<Vars, Result>(day: DayKey, fn: (vars: Vars) => Promise<Result>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['planner', day] }),
  });
}

export function useAddPlannerExercise(day: DayKey) {
  return usePlannerMutation(day, async (exerciseId: string) =>
    (await apiPost<PlannerEntry>(`/planner/${day}/exercises`, { exerciseId })).data,
  );
}

export function useUpdatePlannerEntry(day: DayKey) {
  return usePlannerMutation(day, async ({ id, changes }: { id: string; changes: PlannerEntryUpdate }) =>
    (await apiPatch<PlannerEntry>(`/planner/${day}/exercises/${id}`, changes)).data,
  );
}

export function useRemovePlannerEntry(day: DayKey) {
  return usePlannerMutation(day, (id: string) => apiDelete(`/planner/${day}/exercises/${id}`));
}
