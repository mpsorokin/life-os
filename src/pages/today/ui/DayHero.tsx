import { useRef, type TouchEvent } from 'react';
import { shareOf, tasksOn, type Planner } from '@/entities/planner/index.ts';
import {
  addDays,
  dayAndMonth,
  fromDay,
  monthName,
  plural,
  weekOf,
  weekdayName,
  weekdayShort,
} from '@/shared/lib/index.ts';
import { Icon, shareStyle } from '@/shared/ui/index.ts';
import { titleFor } from '../model/titleFor.ts';
import './dayHero.css';

const SWIPE_PX = 50;

interface Props {
  planner: Planner;
  day: string;
  today: string;
  hour: number;
  onOpen: (day: string) => void;
  onToggleTask: (id: string) => void;
}

function noteFor(left: number, total: number): string {
  if (total === 0) return 'Пока пусто. Это нормально.';
  if (left === 0) return 'Всё сделано. Отдыхайте.';
  return `Осталось ${left} ${plural(left, 'дело', 'дела', 'дел')}. По одному.`;
}

export default function DayHero({
  planner,
  day,
  today,
  hour,
  onOpen,
  onToggleTask,
}: Props) {
  const touch = useRef<{ x: number; y: number } | null>(null);
  const tasks = tasksOn(planner, day);
  const left = tasks.filter((task) => !task.done).length;
  const main = tasks.find((task) => task.main);
  const previous = () => onOpen(addDays(day, -7));
  const next = () => onOpen(addDays(day, 7));

  // На телефоне стрелок нет, как в прототипе: неделя листается смахиванием.
  const onTouchStart = (event: TouchEvent) => {
    const t = event.touches[0];
    touch.current =
      t && event.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
  };
  const onTouchEnd = (event: TouchEvent) => {
    const from = touch.current;
    const to = event.changedTouches[0];
    touch.current = null;
    if (!from || !to) return;
    const dx = to.clientX - from.x;
    if (
      Math.abs(dx) < SWIPE_PX ||
      Math.abs(dx) < 2 * Math.abs(to.clientY - from.y)
    )
      return;
    if (dx > 0) previous();
    else next();
  };

  return (
    <section className="hero">
      <div className="hero-top">
        <div className="hero-number">{fromDay(day).getDate()}</div>
        <div className="hero-text">
          <p>
            {weekdayName(day)}, {monthName(day)}
          </p>
          <h1>{titleFor(day, today, hour)}</h1>
          <p className="hand">{noteFor(left, tasks.length)}</p>
        </div>
        {!main && tasks.length > 0 && (
          <div className="hero-main">
            <span>Если только одно</span>
            <p>Откройте дело и отметьте его главным</p>
          </div>
        )}
        {main && (
          <div className="hero-main" data-done={main.done || undefined}>
            <span>Если только одно</span>
            <b>{main.title}</b>
            <button type="button" onClick={() => onToggleTask(main.id)}>
              {main.done ? 'Вернуть' : 'Готово'}
            </button>
          </div>
        )}
      </div>
      <div
        className="hero-week"
        role="group"
        aria-label="Неделя"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <button
          type="button"
          className="hero-arrow"
          aria-label="Прошлая неделя"
          onClick={previous}
        >
          <Icon name="chevron-left" />
        </button>
        {weekOf(day).map((d) => (
          <button
            type="button"
            key={d}
            className="hero-day"
            aria-current={d === day ? 'date' : undefined}
            aria-label={`${weekdayName(d)}, ${dayAndMonth(d)}${d === today ? ', сегодня' : ''}`}
            onClick={() => onOpen(d)}
          >
            {weekdayShort(d)}
            <b data-today={d === today || undefined}>{fromDay(d).getDate()}</b>
            <i style={shareStyle(d > today ? 0 : (shareOf(planner, d) ?? 0))} />
          </button>
        ))}
        <button
          type="button"
          className="hero-arrow"
          aria-label="Следующая неделя"
          onClick={next}
        >
          <Icon name="chevron-right" />
        </button>
      </div>
    </section>
  );
}
