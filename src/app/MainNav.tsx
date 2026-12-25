import { NavLink } from 'react-router';
import { Icon, type IconName } from '@/shared/ui/index.ts';

const SECTIONS: { to: string; icon: IconName; label: string }[] = [
  { to: '/', icon: 'sun', label: 'Today' },
  { to: '/week', icon: 'calendar-days', label: 'Plan' },
  { to: '/work', icon: 'briefcase', label: 'Work' },
  { to: '/habits', icon: 'repeat', label: 'Habits' },
  { to: '/gym', icon: 'dumbbell', label: 'Gym' },
  { to: '/tree', icon: 'network', label: 'Tree' },
  { to: '/year', icon: 'calendar', label: 'Year' },
];

// At the top on wide screens, at the bottom on phones (styles/layout.css).
export default function MainNav() {
  return (
    <nav className="main-nav" aria-label="Sections">
      {SECTIONS.map(({ to, icon, label }) => (
        <NavLink key={to} to={to} end={to === '/'}>
          <Icon name={icon} />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
