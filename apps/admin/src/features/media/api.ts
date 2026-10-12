import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ApiPaginationMeta } from '@shared-types';
import { apiGet, apiPost } from '@/core/api/client';
import type { BatchApproveResult, MediaSuggestion } from './types';

const PAGE_SIZE = 20;

export function usePendingSuggestions(page: number) {
  return useQuery({
    queryKey: ['media-suggestions', 'pending', page],
    queryFn: async (): Promise<{ items: MediaSuggestion[]; pagination?: ApiPaginationMeta }> => {
      const res = await apiGet<MediaSuggestion[]>('/admin/media-suggestions', { query: { status: 'pending', page, limit: PAGE_SIZE } });
      return { items: res.data, pagination: res.meta?.pagination };
    },
    placeholderData: keepPreviousData,
  });
}

/** Any decision changes the queue and (on approve) the exercise catalog. */
function useReviewMutation<Vars, Result>(fn: (vars: Vars) => Promise<Result>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['media-suggestions'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-exercises'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-exercise-stats'] });
    },
  });
}

export function useApproveSuggestion() {
  return useReviewMutation(async ({ id, replace }: { id: string; replace?: boolean }) =>
    (await apiPost<MediaSuggestion>(`/admin/media-suggestions/${id}/approve`, replace ? { replace: true } : {})).data,
  );
}

export function useRejectSuggestion() {
  return useReviewMutation(async (id: string) => (await apiPost<MediaSuggestion>(`/admin/media-suggestions/${id}/reject`)).data);
}

export function useApproveBatch() {
  return useReviewMutation(async (ids: string[]) =>
    (await apiPost<BatchApproveResult[]>('/admin/media-suggestions/approve-batch', { ids })).data,
  );
}
