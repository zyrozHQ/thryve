import { NavLink } from 'react-router';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-3 py-1 text-sm ${isActive ? 'bg-emerald-700 text-white' : 'text-zinc-700 hover:bg-zinc-200'}`;

/** Story 18-03 — the Diet section's own tabs. */
export function DietNav() {
  return (
    <nav aria-label="Diet" className="mb-4 flex gap-2">
      <NavLink to="/diet" end className={linkClass}>
        Plan
      </NavLink>
      <NavLink to="/diet/foods" className={linkClass}>
        Foods
      </NavLink>
      <NavLink to="/diet/rules" className={linkClass}>
        Rules
      </NavLink>
    </nav>
  );
}
