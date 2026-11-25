import { NavLink, Outlet } from 'react-router';
import { useAuth } from '@/core/auth/AuthContext';
import { INSTANCES, isInstance } from '@/core/instance/instances';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-3 py-1.5 text-sm ${isActive ? 'bg-zinc-900 text-white' : 'text-zinc-700 hover:bg-zinc-200'}`;

export function AppLayout() {
  const { instance, signOut, switchInstance } = useAuth();
  const production = instance === 'production';
  return (
    <>
      {production && (
        <div role="note" className="bg-red-600 px-4 py-1.5 text-center text-sm font-medium text-white">
          Production — changes go to the live app
        </div>
      )}
      <nav className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-2">
          <span className="mr-4 font-semibold">Thryve Admin</span>
          <NavLink to="/" end className={linkClass}>
            Exercises
          </NavLink>
          <NavLink to="/planner" className={linkClass}>
            Planner
          </NavLink>
          <NavLink to="/calendar" className={linkClass}>
            Calendar
          </NavLink>
          <NavLink to="/media-suggestions" className={linkClass}>
            Media suggestions
          </NavLink>
          <NavLink to="/habits" className={linkClass}>
            Habits
          </NavLink>
          <NavLink to="/goal" className={linkClass}>
            Goal
          </NavLink>
          <NavLink to="/diet" className={linkClass}>
            Diet
          </NavLink>
          <select
            aria-label="Instance"
            value={instance}
            onChange={(e) => isInstance(e.target.value) && switchInstance(e.target.value)}
            className={`ml-auto rounded-md border px-2 py-1 text-sm ${
              production ? 'border-red-600 font-semibold text-red-700' : 'border-zinc-300'
            }`}
          >
            {INSTANCES.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
          <button type="button" onClick={signOut} className="text-sm text-zinc-600 underline">
            Sign out
          </button>
        </div>
      </nav>
      <Outlet />
    </>
  );
}
