import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiDelete, apiGet, apiPatch, apiPost, apiPut } from '@/core/api/client';
import { targetPath, type DietPlan, type DietPlans, type DietTarget, type Food, type FoodInput, type PlanMeal, type UnknownFood } from './types';

/** Story 18-03 — every saved diet plan (default, weekdays, dates). */
export function useDietPlans() {
  return useQuery({
    queryKey: ['diet', 'plans'],
    queryFn: async () => (await apiGet<DietPlans>('/admin/diet/plans')).data,
  });
}

export function useSaveDietPlan() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ target, meals }: { target: DietTarget; meals: PlanMeal[] }) =>
      (await apiPut<DietPlan>(targetPath(target), { meals })).data,
    onSuccess: () => client.invalidateQueries({ queryKey: ['diet', 'plans'] }),
  });
}

export function useRemoveDietPlan() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (target: DietTarget) => apiDelete(targetPath(target)),
    onSuccess: () => client.invalidateQueries({ queryKey: ['diet', 'plans'] }),
  });
}

export function useDietRules() {
  return useQuery({
    queryKey: ['diet', 'rules'],
    queryFn: async () => (await apiGet<{ rules: string[] }>('/diet/rules')).data.rules,
  });
}

export function useSaveDietRules() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (rules: string[]) => (await apiPut<{ rules: string[] }>('/admin/diet/rules', { rules })).data.rules,
    onSuccess: () => client.invalidateQueries({ queryKey: ['diet', 'rules'] }),
  });
}

export function useFoods(search: string, needsReview: boolean) {
  return useQuery({
    queryKey: ['diet', 'foods', search, needsReview],
    queryFn: async () =>
      (await apiGet<Food[]>('/admin/diet/foods', { query: { search, needsReview: needsReview ? true : undefined } })).data,
  });
}

export function useUnknownFoods() {
  return useQuery({
    queryKey: ['diet', 'unknown-foods'],
    queryFn: async () => (await apiGet<UnknownFood[]>('/admin/diet/unknown-foods')).data,
  });
}

export function useSaveFood() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, input }: { id?: string; input: FoodInput }) =>
      id ? (await apiPatch<Food>(`/admin/diet/foods/${id}`, input)).data : (await apiPost<Food>('/admin/diet/foods', input)).data,
    onSuccess: () => client.invalidateQueries({ queryKey: ['diet'] }),
  });
}

export function useMarkFoodReviewed() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => (await apiPatch<Food>(`/admin/diet/foods/${id}`, { needsReview: false })).data,
    onSuccess: () => client.invalidateQueries({ queryKey: ['diet', 'foods'] }),
  });
}
