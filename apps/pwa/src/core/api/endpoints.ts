import { api, apiPage, uploadToPresignedUrl } from './client';
import type {
  CalculateResult,
  CloneDayResult,
  DatedPlan,
  DayOfWeek,
  DietDay,
  Exercise,
  FoodItemInput,
  FoodSummary,
  Habit,
  HabitRequest,
  MakeRecurringResult,
  PhysicalBaseline,
  PlannerDay,
  PlannerExercise,
  Profile,
  TodayWorkoutExercise,
  TodayWorkoutSession,
  UploadUrl,
  WeightGoal,
  WeightLog,
  WorkoutCompletionSummary,
  WorkoutDaySummary,
  WorkoutSessionDetail,
  WorkoutSessionSummary,
} from './types';

// Every endpoint the PWA calls — the same set as the iPhone app's
// Core/Networking/Endpoint.swift, minus Apple Health.

export const healthApi = {
  check: (apiKey?: string) => api<Habit[]>('GET', '/habits', { apiKey }),
};

export const profileApi = {
  get: () => api<Profile>('GET', '/profile'),
  update: (body: Partial<Pick<Profile, 'name' | 'currentWeightKg' | 'goalWeightKg' | 'heightCm' | 'bodyFatPercent'>>) =>
    api<Profile>('PATCH', '/profile', { body }),
  setBaseline: (body: PhysicalBaseline) => api<Profile>('POST', '/profile/physical-baseline', { body }),
  uploadAvatar: async (blob: Blob): Promise<string> => {
    const { uploadUrl, key } = await api<UploadUrl>('POST', '/profile/avatar/upload-url', { body: { contentType: 'image/jpeg' } });
    await uploadToPresignedUrl(uploadUrl, blob, 'image/jpeg');
    return (await api<{ avatarUrl: string }>('POST', '/profile/avatar/confirm', { body: { key } })).avatarUrl;
  },
};

export const exercisesApi = {
  list: (q: { bodyPart?: string | null; search?: string; page: number; limit: number }) =>
    apiPage<Exercise>('/exercises', { bodyPart: q.bodyPart, search: q.search, page: q.page, limit: q.limit }),
  get: (id: string) => api<Exercise>('GET', `/exercises/${id}`),
  related: (id: string) => api<Exercise[]>('GET', `/exercises/${id}/related`),
};

export const habitsApi = {
  list: () => api<Habit[]>('GET', '/habits'),
  get: (id: string) => api<Habit>('GET', `/habits/${id}`),
  create: (body: HabitRequest) => api<Habit>('POST', '/habits', { body }),
  update: (id: string, body: HabitRequest) => api<Habit>('PATCH', `/habits/${id}`, { body }),
  remove: (id: string) => api<void>('DELETE', `/habits/${id}`),
  due: (date: string) => api<Habit[]>('GET', '/habits/due', { query: { date } }),
  markDone: (id: string, date: string) => api<unknown>('POST', `/habits/${id}/completions/${date}`),
  unmarkDone: (id: string, date: string) => api<void>('DELETE', `/habits/${id}/completions/${date}`),
  sweep: () => api<unknown>('POST', '/habits/sweep'),
};

export const plannerApi = {
  day: (day: DayOfWeek) => api<PlannerDay>('GET', `/planner/${day}`),
  add: (day: DayOfWeek, exerciseId: string) => api<PlannerExercise>('POST', `/planner/${day}/exercises`, { body: { exerciseId } }),
  update: (day: DayOfWeek, entryId: string, body: { sets: number; reps: number; weight?: number | null }) =>
    api<PlannerExercise>('PATCH', `/planner/${day}/exercises/${entryId}`, { body }),
  remove: (day: DayOfWeek, entryId: string) => api<void>('DELETE', `/planner/${day}/exercises/${entryId}`),
  cloneFrom: (day: DayOfWeek, source: DayOfWeek) => api<CloneDayResult>('POST', `/planner/${day}/clone-from/${source}`),
};

export const datedPlanApi = {
  get: (date: string) => api<DatedPlan>('GET', `/planner/dates/${date}`),
  reset: (date: string) => api<void>('DELETE', `/planner/dates/${date}`),
  add: (date: string, exerciseId: string) => api<PlannerExercise>('POST', `/planner/dates/${date}/exercises`, { body: { exerciseId } }),
  update: (date: string, entryId: string, body: { sets: number; reps: number; weight?: number | null }) =>
    api<PlannerExercise>('PATCH', `/planner/dates/${date}/exercises/${entryId}`, { body }),
  remove: (date: string, entryId: string) => api<void>('DELETE', `/planner/dates/${date}/exercises/${entryId}`),
  swap: (date: string, entryId: string, exerciseId: string) =>
    api<PlannerExercise>('POST', `/planner/dates/${date}/exercises/${entryId}/swap`, { body: { exerciseId } }),
  makeRecurring: (date: string, day: DayOfWeek, mode: 'add' | 'replace') =>
    api<MakeRecurringResult>('POST', `/planner/dates/${date}/make-recurring`, { body: { day, mode } }),
  move: (from: string, to: string) => api<DatedPlan>('POST', `/planner/dates/${from}/move`, { body: { to } }),
};

export const workoutApi = {
  today: () => api<TodayWorkoutSession>('GET', '/workout-sessions/today'),
  day: (date: string) => api<TodayWorkoutSession>('GET', `/workout-sessions/day/${date}`),
  setDone: (exerciseId: string, isDone: boolean) =>
    api<TodayWorkoutExercise>('PATCH', `/workout-sessions/today/exercises/${exerciseId}`, { body: { isDone } }),
  skip: (exerciseId: string, reason: string) =>
    api<TodayWorkoutExercise>('PUT', `/workout-sessions/today/exercises/${exerciseId}/skip`, { body: { reason } }),
  unskip: (exerciseId: string) => api<TodayWorkoutExercise>('DELETE', `/workout-sessions/today/exercises/${exerciseId}/skip`),
  complete: () => api<WorkoutCompletionSummary>('POST', '/workout-sessions/today/complete'),
  weekSummary: (from: string, to: string) => api<WorkoutDaySummary[]>('GET', '/workout-sessions/week-summary', { query: { from, to } }),
  ledger: (q: { search?: string; from?: string | null; page: number; limit: number }) =>
    apiPage<WorkoutSessionSummary>('/workout-sessions', { search: q.search, from: q.from, page: q.page, limit: q.limit }),
  session: (id: string) => api<WorkoutSessionDetail>('GET', `/workout-sessions/${id}`),
  uploadSelfie: async (blob: Blob): Promise<string> => {
    const { uploadUrl, key } = await api<UploadUrl>('POST', '/workout-sessions/today/selfie/upload-url', { body: { contentType: 'image/jpeg' } });
    await uploadToPresignedUrl(uploadUrl, blob, 'image/jpeg');
    return (await api<{ selfieUrl: string }>('POST', '/workout-sessions/today/selfie/confirm', { body: { key } })).selfieUrl;
  },
};

export const weightApi = {
  list: (from?: string) => api<WeightLog[]>('GET', '/weight-logs', { query: { from } }),
  logToday: (weightKg: number, waistCm?: number) => api<WeightLog>('PUT', '/weight-logs/today', { body: { weightKg, waistCm } }),
  goal: () => api<WeightGoal | null>('GET', '/goal'),
};

export const dietApi = {
  day: (date: string) => api<DietDay>('GET', `/diet/days/${date}`),
  rules: async () => (await api<{ rules: string[] }>('GET', '/diet/rules')).rules,
  logAsPlanned: (date: string, mealId: string, optionLabel: string) =>
    api<DietDay>('PUT', `/diet/days/${date}/meals/${mealId}/log`, { body: { kind: 'as_planned', optionLabel } }),
  logItems: (date: string, mealId: string, items: FoodItemInput[]) =>
    api<DietDay>('PUT', `/diet/days/${date}/meals/${mealId}/log`, { body: { kind: 'items', items } }),
  clearLog: (date: string, mealId: string) => api<DietDay>('DELETE', `/diet/days/${date}/meals/${mealId}/log`),
  addExtra: (date: string, items: FoodItemInput[]) => api<DietDay>('POST', `/diet/days/${date}/extras`, { body: { items } }),
  deleteExtra: (date: string, id: string) => api<DietDay>('DELETE', `/diet/days/${date}/extras/${id}`),
  calculate: (items: FoodItemInput[]) => api<CalculateResult>('POST', '/diet/calculate', { body: { items } }),
  searchFoods: (search: string) => api<FoodSummary[]>('GET', '/diet/foods', { query: { search, limit: 30 } }),
};

export interface PushSubscriptionView {
  endpoint: string;
  mealReminders: boolean;
  weighInReminders: boolean;
}

export const pushApi = {
  publicKey: async () => (await api<{ publicKey: string | null }>('GET', '/push/vapid-public-key')).publicKey,
  subscribe: (body: { endpoint: string; keys: { p256dh: string; auth: string }; mealReminders?: boolean; weighInReminders?: boolean }) =>
    api<PushSubscriptionView>('POST', '/push/subscriptions', { body }),
  unsubscribe: (endpoint: string) => api<void>('DELETE', '/push/subscriptions', { body: { endpoint } }),
  test: () => api<{ sent: number }>('POST', '/push/test'),
};
