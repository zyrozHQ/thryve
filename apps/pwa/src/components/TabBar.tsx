import { NavLink } from 'react-router';
import { Icon, type IconName } from './Icon';

const TABS: { to: string; label: string; icon: IconName }[] = [
  { to: '/workout', label: 'Workout', icon: 'dumbbell' },
  { to: '/habits', label: 'Habits', icon: 'checkCircle' },
  { to: '/diet', label: 'Diet', icon: 'forkKnife' },
  { to: '/library', label: 'Library', icon: 'books' },
  { to: '/progress', label: 'Progress', icon: 'insights' },
];

/** The iPhone app's five tabs, volt-green when active. */
export function TabBar() {
  return (
    <nav className="tabbar" aria-label="Main">
      <div className="tabbar-inner">
        {TABS.map((tab) => (
          <NavLink key={tab.to} to={tab.to} className={({ isActive }) => `tab${isActive ? ' active' : ''}`}>
            <Icon name={tab.icon} size={24} />
            <span>{tab.label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
