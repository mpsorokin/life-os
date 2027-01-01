import { Link, useLocation, useMatches } from 'react-router';
import ExampleNotice from '@/app/ExampleNotice.tsx';
import { sectionOf, SECTIONS, type Section } from '@/app/sections.ts';
import { calendarStore, viewPath } from '@/entities/account/index.ts';
import { inboxTasks, usePlanner } from '@/entities/planner/index.ts';
import { PATHS, pathTo } from '@/shared/config/index.ts';
import { useMedia, useStoredValue, useDayParam } from '@/shared/lib/index.ts';
import { Icon, type IconName } from '@/shared/ui/index.ts';
import { usePlannerLink } from '@/widgets/section-tabs/index.ts';

export default function MainNav({
  settings,
  shortcuts,
}: {
  settings: (button: HTMLButtonElement) => void;
  shortcuts: (button: HTMLButtonElement) => void;
}) {
  const current = sectionOf(useMatches());
  const { view } = useStoredValue(calendarStore);
  const { pathname } = useLocation();
  const link = usePlannerLink();
  const { today, day } = useDayParam();
  const count = inboxTasks(usePlanner(today)).length;
  const wide = useMedia('(min-width: 1001px)');
  const selected = [PATHS.work, PATHS.inbox, PATHS.gym, PATHS.insights].find(
    (path) => pathname === path || pathname.startsWith(path + '/'),
  );
  const section = (id: Section) => {
    const { to, icon, label } = SECTIONS[id];
    return (
      <Link
        key={id}
        title={label}
        to={id === 'planner' ? link(viewPath(view)) : to}
        aria-current={
          id === current && !(selected && wide) ? 'page' : undefined
        }
      >
        <Icon name={icon} />
        <span>{label}</span>
      </Link>
    );
  };
  const shortcut = (to: string, icon: IconName, label: string) => (
    <Link
      className="shortcut"
      aria-label={
        'Open ' +
        label +
        (to === PATHS.inbox && count > 0
          ? ', ' + count + ' open ' + (count === 1 ? 'task' : 'tasks')
          : '')
      }
      title={label}
      aria-current={wide && selected === to ? 'page' : undefined}
      to={
        to === PATHS.insights && current === 'today'
          ? pathTo.insights('7', day)
          : link(to)
      }
    >
      <Icon name={icon} />
      <span>{label}</span>
      {to === PATHS.inbox && count > 0 && (
        <b>
          {Math.min(99, count)}
          {count > 99 ? '+' : ''}
        </b>
      )}
    </Link>
  );
  return (
    <>
      <div className="brand">
        <svg className="brand-mark" viewBox="0 0 36 36" aria-hidden="true">
          <rect width="36" height="36" rx="11" fill="var(--primary)" />
          <g fill="none" strokeLinecap="round" strokeWidth="2.5">
            <circle cx="18" cy="18" r="11" stroke="white" opacity=".34" />
            <path d="M18 7a11 11 0 1 1-11 11" stroke="white" />
            <path
              d="m13.5 18 3.2 3.5 6-7"
              stroke="#d1f488"
              strokeLinejoin="round"
            />
          </g>
        </svg>
        <span>Life OS</span>
        <ExampleNotice />
      </div>
      <nav className="main-nav" aria-label="Sections">
        <small>Workspace</small>
        {section('today')}
        {shortcut(PATHS.inbox, 'inbox', 'Inbox')}
        {section('planner')}
        {shortcut(PATHS.work, 'briefcase', 'Work')}
        <small>Personal</small>
        {section('goals')}
        {section('lifestyle')}
        {shortcut(PATHS.gym, 'dumbbell', 'Gym')}
        {section('reading')}
        <small>Overview</small>
        {shortcut(PATHS.insights, 'chart', 'Insights')}
        <button
          type="button"
          className="shortcut"
          title="Settings"
          aria-label="Open settings"
          aria-haspopup="dialog"
          onClick={(event) => settings(event.currentTarget)}
        >
          <Icon name="sliders" />
          <span>Settings</span>
        </button>
      </nav>
      <button
        type="button"
        className="shortcut keys"
        title="Keyboard shortcuts"
        aria-label="Show shortcuts"
        onClick={(event) => shortcuts(event.currentTarget)}
      >
        <Icon name="keyboard" />
        <span>Shortcuts</span>
      </button>
    </>
  );
}
