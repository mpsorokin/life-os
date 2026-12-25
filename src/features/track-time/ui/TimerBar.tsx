import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import {
  findProject,
  runningEntry,
  usePlanner,
  type TimeEntry,
} from '@/entities/planner/index.ts';
import { PATHS } from '@/shared/config/index.ts';
import { pad2, useToday } from '@/shared/lib/index.ts';
import { color, Icon } from '@/shared/ui/index.ts';
import { stopTracking } from '../model.ts';
import './timerBar.css';

const clock = (ms: number) => {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(seconds / 3600)}:${pad2(Math.floor(seconds / 60) % 60)}:${pad2(seconds % 60)}`;
};

function Clock({ entry }: { entry: TimeEntry }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(tick);
  }, []);
  return <time role="timer">{clock(now - entry.start)}</time>;
}

// The running timer, seen on every page
export function TimerBar() {
  const planner = usePlanner(useToday());
  const entry = runningEntry(planner);
  if (!entry) return null;
  const project = findProject(planner, entry.project);
  return (
    <section
      className="timer-bar tinted"
      aria-label="Timer running"
      style={color(project?.color ?? 'var(--accent)')}
    >
      <i aria-hidden="true" />
      <Link to={PATHS.time}>
        <b>{entry.note || project?.name || 'No description'}</b>
        {entry.note && project && <span>{project.name}</span>}
      </Link>
      <Clock entry={entry} />
      <button type="button" aria-label="Stop" onClick={stopTracking}>
        <Icon name="square" />
      </button>
    </section>
  );
}
