import { NavLink } from 'react-router';
import { Icon, type IconName } from '@/shared/ui/index.ts';

const SECTIONS: { to: string; icon: IconName; label: string }[] = [
  { to: '/', icon: 'sun', label: 'Сегодня' },
  { to: '/week', icon: 'calendar-days', label: 'Неделя' },
  { to: '/habits', icon: 'repeat', label: 'Привычки' },
  { to: '/gym', icon: 'dumbbell', label: 'Зал' },
  { to: '/tree', icon: 'network', label: 'Дерево' },
  { to: '/year', icon: 'calendar', label: 'Год' },
];

// На широком экране сверху, на телефоне снизу (styles/layout.css).
export default function MainNav() {
  return (
    <nav className="main-nav" aria-label="Разделы">
      {SECTIONS.map(({ to, icon, label }) => (
        <NavLink key={to} to={to} end>
          <Icon name={icon} />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
