import { keepPreviousData, QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ApiPaginationMeta } from '@shared-types';
import { apiGet, apiPatch, apiPost } from '@/core/api/client';
import type { AdminExercise, ExerciseFilters, ExerciseUpdate, MissingFilter, MissingMediaCounts } from './types';

const PAGE_SIZE = 25;

function filterQuery({ search, bodyPart, equipment, includeHidden }: ExerciseFilters) {
  return {
    search: search.trim() || undefined,
    bodyPart: bodyPart || undefined,
    equipment: equipment || undefined,
    includeHidden: includeHidden || undefined,
  };
}

/** The filters plus the Missing option — exactly which exercises the list shows. */
function matchQuery(filters: ExerciseFilters, missing: MissingFilter) {
  return { ...filterQuery(filters), missing: missing === 'all' ? undefined : missing };
}

export function useAdminExercises(filters: ExerciseFilters, missing: MissingFilter, page: number) {
  return useQuery({
    queryKey: ['admin-exercises', filters, missing, page],
    queryFn: async (): Promise<{ items: AdminExercise[]; pagination?: ApiPaginationMeta }> => {
      const res = await apiGet<AdminExercise[]>('/admin/exercises', {
        query: { ...matchQuery(filters, missing), page, limit: PAGE_SIZE },
      });
      return { items: res.data, pagination: res.meta?.pagination };
    },
    // Keep the current page on screen while the next one loads.
    placeholderData: keepPreviousData,
  });
}

export function useMissingMediaCounts(filters: ExerciseFilters) {
  return useQuery({
    queryKey: ['admin-exercise-stats', filters],
    queryFn: async () => (await apiGet<MissingMediaCounts>('/admin/exercises/stats', { query: filterQuery(filters) })).data,
    placeholderData: keepPreviousData,
  });
}

/** After any write: cache the exercise and refetch the list and counts. */
function saved(queryClient: QueryClient, exercise: AdminExercise): void {
  queryClient.setQueryData(['admin-exercise', exercise.id], exercise);
  void queryClient.invalidateQueries({ queryKey: ['admin-exercises'] });
  void queryClient.invalidateQueries({ queryKey: ['admin-exercise-stats'] });
}

export function useAdminExercise(id: string) {
  return useQuery({
    queryKey: ['admin-exercise', id],
    queryFn: async () => (await apiGet<AdminExercise>(`/admin/exercises/${id}`)).data,
  });
}

/** Story 13-03 — saves the changed fields; the list and counts refetch. */
export function useUpdateAdminExercise(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (changes: ExerciseUpdate) => (await apiPatch<AdminExercise>(`/admin/exercises/${id}`, changes)).data,
    onSuccess: (updated) => saved(queryClient, updated),
  });
}

/** Story 13-04 — a custom exercise. */
export function useCreateAdminExercise() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (fields: ExerciseUpdate) => (await apiPost<AdminExercise>('/admin/exercises', fields)).data,
    onSuccess: (created) => saved(queryClient, created),
  });
}

/** Story 13-04 — hide or unhide. */
export function useSetExerciseHidden() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, hidden }: { id: string; hidden: boolean }) =>
      (await apiPost<AdminExercise>(`/admin/exercises/${id}/${hidden ? 'hide' : 'unhide'}`)).data,
    onSuccess: (updated) => saved(queryClient, updated),
  });
}

/** Story 13-08 — what a bulk action applies to: the selected rows, or every
 * exercise the current filters match ("select all matching"). */
export type BulkTarget = { ids: string[] } | { filters: ExerciseFilters; missing: MissingFilter };

/** Story 13-08 — hide or unhide a selection in one request. */
export function useSetExercisesHidden() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ target, hidden }: { target: BulkTarget; hidden: boolean }) => {
      const action = hidden ? 'hide' : 'unhide';
      const res =
        'ids' in target
          ? await apiPost<{ updated: number }>(`/admin/exercises/${action}-batch`, { ids: target.ids })
          : await apiPost<{ updated: number }>(`/admin/exercises/${action}-matching`, matchQuery(target.filters, target.missing));
      return res.data;
    },
    onSuccess: () => {
      // Each changed exercise's cached detail is stale too.
      void queryClient.invalidateQueries({ queryKey: ['admin-exercise'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-exercises'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-exercise-stats'] });
    },
  });
}
