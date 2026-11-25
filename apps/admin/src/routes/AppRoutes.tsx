import { Navigate, Route, Routes } from 'react-router';
import { useAuth } from '@/core/auth/AuthContext';
import { LoginPage } from '@/features/auth/LoginPage';
import { ExerciseEditPage } from '@/features/exercises/ExerciseEditPage';
import { ExercisesPage } from '@/features/exercises/ExercisesPage';
import { NewExercisePage } from '@/features/exercises/NewExercisePage';
import { DietPlanPage } from '@/features/diet/DietPlanPage';
import { FoodsPage } from '@/features/diet/FoodsPage';
import { RulesPage } from '@/features/diet/RulesPage';
import { GoalPage } from '@/features/goal/GoalPage';
import { HabitsPage } from '@/features/habits/HabitsPage';
import { MediaSuggestionsPage } from '@/features/media/MediaSuggestionsPage';
import { CalendarPage } from '@/features/planner/CalendarPage';
import { PlannerPage } from '@/features/planner/PlannerPage';
import { AppLayout } from './AppLayout';

/** The one auth split: signed-in routes (inside the nav layout) vs login. */
function RequireKey() {
  const { adminKey } = useAuth();
  return adminKey ? <AppLayout /> : <Navigate to="/login" replace />;
}

function LoginRoute() {
  const { adminKey } = useAuth();
  return adminKey ? <Navigate to="/" replace /> : <LoginPage />;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginRoute />} />
      <Route element={<RequireKey />}>
        <Route path="/" element={<ExercisesPage />} />
        <Route path="/exercises/new" element={<NewExercisePage />} />
        <Route path="/exercises/:id" element={<ExerciseEditPage />} />
        <Route path="/planner" element={<PlannerPage />} />
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/media-suggestions" element={<MediaSuggestionsPage />} />
        <Route path="/habits" element={<HabitsPage />} />
        <Route path="/goal" element={<GoalPage />} />
        <Route path="/diet" element={<DietPlanPage />} />
        <Route path="/diet/foods" element={<FoodsPage />} />
        <Route path="/diet/rules" element={<RulesPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
