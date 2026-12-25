import { Link, useMatches } from 'react-router';
import { sectionOf, SECTIONS } from '@/app/sections.ts';
import { calendarStore, viewPath } from '@/entities/account/index.ts';
import { useStoredValue } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';

// At the top on wide screens, at the bottom on phones (styles/layout.css).
export default function MainNav() {
  const current = sectionOf(useMatches());
  const { view } = useStoredValue(calendarStore);
  return (
    <nav className="main-nav" aria-label="Sections">
      {Object.entries(SECTIONS).map(([id, { to, icon, label }]) => (
        <Link
          key={id}
          to={id === 'planner' ? viewPath(view) : to}
          aria-current={id === current ? 'page' : undefined}
        >
          <Icon name={icon} />
          {label}
        </Link>
      ))}
    </nav>
  );
}
