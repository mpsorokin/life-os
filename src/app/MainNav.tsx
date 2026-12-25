import { Link, useMatches } from 'react-router';
import { sectionOf, SECTIONS } from '@/app/sections.ts';
import { Icon } from '@/shared/ui/index.ts';

// At the top on wide screens, at the bottom on phones (styles/layout.css).
export default function MainNav() {
  const current = sectionOf(useMatches());
  return (
    <nav className="main-nav" aria-label="Sections">
      {Object.entries(SECTIONS).map(([id, { to, icon, label }]) => (
        <Link
          key={id}
          to={to}
          aria-current={id === current ? 'page' : undefined}
        >
          <Icon name={icon} />
          {label}
        </Link>
      ))}
    </nav>
  );
}
