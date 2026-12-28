import { useLayoutEffect, useRef } from 'react';
import { NavLink } from 'react-router';
import './sectionTabs.css';

interface Props {
  label: string;
  tabs: readonly (readonly [to: string, name: string])[]; // the first is the section itself
}

// The pages of a section next to its title
export function SectionTabs({ label, tabs }: Props) {
  const nav = useRef<HTMLElement>(null);
  // Where the names do not fit, the strip opens with the current one in sight. The page
  // itself does not move.
  useLayoutEffect(() => {
    const strip = nav.current;
    const tab = strip?.querySelector<HTMLElement>('[aria-current]');
    if (strip && tab)
      strip.scrollLeft = tab.offsetLeft + tab.offsetWidth - strip.clientWidth;
  }, []);
  return (
    <nav
      ref={nav}
      className="segment section-tabs"
      aria-label={label}
      data-many={tabs.length > 3 || undefined}
    >
      {tabs.map(([to, name], i) => (
        <NavLink key={to} to={to} end={i === 0}>
          {name}
        </NavLink>
      ))}
    </nav>
  );
}
