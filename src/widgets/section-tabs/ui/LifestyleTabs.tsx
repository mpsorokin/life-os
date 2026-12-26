import { useLayoutEffect, useRef } from 'react';
import { NavLink } from 'react-router';
import { PATHS } from '@/shared/config/index.ts';
import './lifestyleTabs.css';

export function LifestyleTabs() {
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
      className="segment lifestyle-tabs"
      aria-label="Lifestyle view"
    >
      <NavLink to={PATHS.habits}>Habits</NavLink>
      <NavLink to={PATHS.weight}>Weight</NavLink>
      <NavLink to={PATHS.nutrition}>Nutrition</NavLink>
    </nav>
  );
}
