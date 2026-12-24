import type { Task } from '@/entities/planner/index.ts';

const minutes = (time: string) => {
  const [h = 0, m = 0] = time.split(':').map(Number);
  return h * 60 + m;
};

export interface DayLineLayout {
  hours: { label: string; at: number }[];
  events: { task: Task; at: number; below: boolean }[];
  now: number | null; // доля от 0 до 1, null — сейчас вне линии
  past: number;
  next: Task | undefined;
}

// Линия от 8 до 22 часов, шире, если есть дела раньше или позже.
export function layoutDayLine(
  tasks: Task[],
  now: Date,
  isToday: boolean,
): DayLineLayout {
  const timed = tasks
    .flatMap((task) => (task.time ? [{ task, at: minutes(task.time) }] : []))
    .sort((a, b) => a.at - b.at);
  const from = Math.min(8 * 60, ...timed.map((t) => t.at - 30));
  const to = Math.max(22 * 60, ...timed.map((t) => t.at + 30));
  const place = (m: number) => (m - from) / (to - from);
  const current = now.getHours() * 60 + now.getMinutes();

  const hours = [];
  for (let h = Math.ceil(from / 60); h * 60 <= to; h += 2)
    hours.push({ label: `${h}:00`, at: place(h * 60) });

  // Близкие подписи чередуются сверху и снизу
  let last = Number.NEGATIVE_INFINITY;
  let below = false;
  const events = timed.map(({ task, at }) => {
    below = at - last < 225 ? !below : false;
    last = at;
    return { task, at: place(at), below };
  });

  return {
    hours,
    events,
    now: isToday && current >= from && current <= to ? place(current) : null,
    past: isToday ? Math.min(Math.max(place(current), 0), 1) : 0,
    next: isToday
      ? timed.find((t) => !t.task.done && t.at >= current)?.task
      : undefined,
  };
}
