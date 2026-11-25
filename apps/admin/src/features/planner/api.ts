import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiDelete, apiGet, apiPatch, apiPost } from '@/core/api/client';
import {
  targetKey,
  targetPath,
  type CloneResult,
  type DatedPlan,
  type DatedPlanSummary,
  type DayKey,
  type PlannerDay,
  type PlannerEntry,
  type PlannerEntryUpdate,
  type PlanTarget,
} from './types';

/** Story 13-05 — the app's own Planner endpoints (the admin key opens them). */
export function usePlannerDay(day: DayKey) {
  return useQuery({
    queryKey: targetKey({ kind: 'day', day }),
    queryFn: async () => (await apiGet<PlannerDay>(`/planner/${day}`)).data,
  });
}

/** Story 17-05 — the plan that applies to one date (one-time or weekly). */
export function useDatedPlan(date: string) {
  return useQuery({
    queryKey: targetKey({ kind: 'date', date }),
    queryFn: async () => (await apiGet<DatedPlan>(`/planner/dates/${date}`)).data,
  });
}

/** Story 17-05 — the Calendar's range (inclusive, ≤ 93 days). */
export function useDatedPlanRange(from: string, to: string) {
  return useQuery({
    queryKey: ['planner', 'range', from, to],
    queryFn: async () =>
      (await apiGet<DatedPlanSummary[]>(`/planner/dates?from=${from}&to=${to}`)).data,
  });
}

/** Every change reloads the plan (and every date view, since a weekly
 * change shows through dates without a one-time plan), so the screen always
 * matches the server — even when the phone changed it meanwhile (a 409). */
function usePlannerMutation<Vars, Result>(fn: (vars: Vars) => Promise<Result>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['planner'] }),
  });
}

export function useAddPlannerExercise(target: PlanTarget) {
  return usePlannerMutation(
    async (exerciseId: string) =>
      (await apiPost<PlannerEntry>(`${targetPath(target)}/exercises`, { exerciseId })).data,
  );
}

export function useUpdatePlannerEntry(target: PlanTarget) {
  return usePlannerMutation(
    async ({ id, changes }: { id: string; changes: PlannerEntryUpdate }) =>
      (await apiPatch<PlannerEntry>(`${targetPath(target)}/exercises/${id}`, changes)).data,
  );
}

export function useRemovePlannerEntry(target: PlanTarget) {
  return usePlannerMutation((id: string) => apiDelete(`${targetPath(target)}/exercises/${id}`));
}

/** Story 17-05 — back to the weekday's plan. */
export function useResetDatedPlan(date: string) {
  return usePlannerMutation(() => apiDelete(`/planner/dates/${date}`));
}

/** Story 17-05 — moves a date's one-time plan to another date. */
export function useMoveDatedPlan(date: string) {
  return usePlannerMutation(
    async (to: string) => (await apiPost<DatedPlan>(`/planner/dates/${date}/move`, { to })).data,
  );
}

/** Story 14-01 — appends another day's exercises (skips duplicates and hidden). */
export function useCloneDay(day: DayKey) {
  return usePlannerMutation(
    async (sourceDay: DayKey) =>
      (await apiPost<CloneResult>(`/planner/${day}/clone-from/${sourceDay}`)).data,
  );
}
