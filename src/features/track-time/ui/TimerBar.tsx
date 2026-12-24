import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import {
  findProject,
  runningEntry,
  usePlanner,
  type TimeEntry,
} from '@/entities/planner/index.ts';
import { toDay, useNow } from '@/shared/lib/index.ts';
import { color, Icon } from '@/shared/ui/index.ts';
import { stopTracking } from '../model.ts';
import './timerBar.css';

const clock = (ms: number) => {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${Math.floor(seconds / 3600)}:${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}`;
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
  const planner = usePlanner(toDay(useNow()));
  const entry = runningEntry(planner);
  if (!entry) return null;
  const project = findProject(planner, entry.project);
  return (
    <section
      className="timer-bar tinted"
      aria-label="Идёт учёт времени"
      style={color(project?.color ?? 'var(--accent)')}
    >
      <i aria-hidden="true" />
      <Link to="/work/time">
        <b>{entry.note || project?.name || 'Без описания'}</b>
        {entry.note && project && <span>{project.name}</span>}
      </Link>
      <Clock entry={entry} />
      <button type="button" aria-label="Остановить" onClick={stopTracking}>
        <Icon name="square" />
      </button>
    </section>
  );
}
