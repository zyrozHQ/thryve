import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router';
import { TabBar } from '@/components/TabBar';
import { setUnauthorizedHandler } from '@/core/api/client';
import { habitsApi } from '@/core/api/endpoints';
import { apiKeyStore, onboardingStore } from '@/core/storage';
import { ConnectScreen } from '@/features/connect/ConnectScreen';
import { DietScreen } from '@/features/diet/DietScreen';
import { HabitFormScreen } from '@/features/habits/HabitFormScreen';
import { HabitsScreen } from '@/features/habits/HabitsScreen';
import { ExerciseDetailScreen } from '@/features/library/ExerciseDetailScreen';
import { LibraryScreen } from '@/features/library/LibraryScreen';
import { OnboardingScreen } from '@/features/onboarding/OnboardingScreen';
import { DatePlannerScreen } from '@/features/planner/DatePlannerScreen';
import { WeeklyPlannerScreen } from '@/features/planner/WeeklyPlannerScreen';
import { BaselineScreen } from '@/features/settings/BaselineScreen';
import { DiaryScreen } from '@/features/settings/DiaryScreen';
import { NotificationsScreen } from '@/features/settings/NotificationsScreen';
import { SessionDetailScreen } from '@/features/settings/SessionDetailScreen';
import { SettingsScreen } from '@/features/settings/SettingsScreen';
import { WeightLogScreen } from '@/features/settings/WeightLogScreen';
import { SplashScreen } from '@/features/splash/SplashScreen';
import { CompletionScreen } from '@/features/workout/CompletionScreen';
import { DayWorkoutScreen } from '@/features/workout/DayWorkoutScreen';
import { WorkoutScreen } from '@/features/workout/WorkoutScreen';

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 15_000, retry: 1, refetchOnWindowFocus: true } },
});

type Launch = 'splash' | 'connect' | 'onboarding' | 'main';

/** Splash (with the catch-up habit sweep) → connect (API key) → onboarding
 * (physical baseline) → the five tabs — the iPhone's AppRootViewModel. */
export function App() {
  const [launch, setLaunch] = useState<Launch>('splash');

  const afterConnect = useCallback(() => setLaunch(onboardingStore.isDone() ? 'main' : 'onboarding'), []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      apiKeyStore.clear();
      queryClient.clear();
      setLaunch('connect');
    });
  }, []);

  const splashDone = useCallback(async () => {
    if (apiKeyStore.get() === null) {
      setLaunch('connect');
      return;
    }
    // Catch-up habit sweep (the backend sleeps, so the midnight job may not have run).
    await Promise.race([habitsApi.sweep().catch(() => undefined), new Promise((r) => setTimeout(r, 20_000))]);
    afterConnect();
  }, [afterConnect]);

  return (
    <QueryClientProvider client={queryClient}>
      {launch === 'splash' ? <SplashScreen onFinished={splashDone} /> : null}
      {launch === 'connect' ? <ConnectScreen onConnected={afterConnect} /> : null}
      {launch === 'onboarding' ? (
        <OnboardingScreen
          onFinished={() => {
            onboardingStore.markDone();
            setLaunch('main');
          }}
        />
      ) : null}
      {launch === 'main' ? (
        <BrowserRouter>
          <MainRoutes
            onSignOut={() => {
              apiKeyStore.clear();
              queryClient.clear();
              setLaunch('connect');
            }}
            onResetOnboarding={() => {
              onboardingStore.reset();
              queryClient.clear();
              setLaunch('onboarding');
            }}
          />
        </BrowserRouter>
      ) : null}
    </QueryClientProvider>
  );
}

/** Tabbed screens: the content scrolls between the top and the tab bar, which
 * always stays at the bottom. Each new page starts at the top. */
function TabLayout() {
  const scroller = useRef<HTMLDivElement>(null);
  const { pathname } = useLocation();
  useEffect(() => {
    scroller.current?.scrollTo?.({ top: 0 });
  }, [pathname]);
  return (
    <div className="app">
      <div className="app-scroll" ref={scroller}>
        <Outlet />
      </div>
      <TabBar />
    </div>
  );
}

/** A tapped notification opens its screen (the service worker posts the URL). */
function NotificationNavigation() {
  const navigate = useNavigate();
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return undefined;
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === 'navigate' && typeof event.data.url === 'string') navigate(event.data.url);
    };
    navigator.serviceWorker.addEventListener('message', onMessage);
    return () => navigator.serviceWorker.removeEventListener('message', onMessage);
  }, [navigate]);
  return null;
}

function MainRoutes({ onSignOut, onResetOnboarding }: { onSignOut: () => void; onResetOnboarding: () => void }) {
  return (
    <>
      <NotificationNavigation />
      <Routes>
        <Route element={<TabLayout />}>
          <Route path="/workout" element={<WorkoutScreen />} />
          <Route path="/workout/today" element={<DayWorkoutScreen />} />
          <Route path="/workout/day/:date" element={<DayWorkoutScreen />} />
          <Route path="/plan/:date" element={<DatePlannerScreen />} />
          <Route path="/weight" element={<WeightLogScreen />} />
          <Route path="/habits" element={<HabitsScreen />} />
          <Route path="/habits/new" element={<HabitFormScreen />} />
          <Route path="/habits/:id" element={<HabitFormScreen />} />
          <Route path="/diet" element={<DietScreen />} />
          <Route path="/library" element={<LibraryScreen />} />
          <Route path="/library/:id" element={<ExerciseDetailScreen />} />
          <Route path="/progress" element={<SettingsScreen onSignOut={onSignOut} onResetOnboarding={onResetOnboarding} />} />
          <Route path="/progress/planner" element={<WeeklyPlannerScreen />} />
          <Route path="/progress/diary" element={<DiaryScreen />} />
          <Route path="/progress/diary/:id" element={<SessionDetailScreen />} />
          <Route path="/progress/baseline" element={<BaselineScreen />} />
          <Route path="/progress/notifications" element={<NotificationsScreen />} />
          <Route path="/progress/weight" element={<WeightLogScreen />} />
        </Route>
        <Route path="/workout/complete" element={<CompletionScreen />} />
        <Route path="*" element={<Navigate to="/workout" replace />} />
      </Routes>
    </>
  );
}
