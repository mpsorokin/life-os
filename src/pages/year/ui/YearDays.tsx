import { useEffect, useRef, useState } from 'react';
import { usePlanner } from '@/entities/planner/index.ts';
import { newTask } from '@/features/edit-task/index.ts';
import { fromDay, toDay, useNow } from '@/shared/lib/index.ts';
import { color, Icon } from '@/shared/ui/index.ts';
import MonthCard from './MonthCard.tsx';
import YearTabs from './YearTabs.tsx';

export default function YearDays() {
  const today = toDay(useNow());
  const planner = usePlanner(today);
  const thisYear = fromDay(today).getFullYear();
  const [year, setYear] = useState(thisYear);
  const [only, setOnly] = useState<string | null>(null);
  const months = useRef<HTMLDivElement>(null);
  const habit = planner.habits.find((h) => h.id === only);

  // From the first year with entries to the next one
  const first = Math.min(
    thisYear,
    ...Object.keys(planner.marks).map((day) => fromDay(day).getFullYear()),
  );
  const years = Array.from(
    { length: thisYear + 2 - first },
    (_, i) => first + i,
  );

  // On a phone the months are stacked: scroll to the current one.
  useEffect(() => {
    if (window.matchMedia('(max-width: 640px)').matches)
      months.current
        ?.querySelector('[data-current]')
        ?.scrollIntoView({ block: 'center' });
  }, [year]);

  return (
    <>
      <div className="page-head">
        <h1 className="year-number">{year}</h1>
        <div className="head-actions">
          <YearTabs />
          <button
            type="button"
            className="btn soft"
            onClick={() => newTask(today)}
          >
            Добавить дело
          </button>
          <div className="segment" role="group" aria-label="Год">
            {years.map((y) => (
              <button
                type="button"
                key={y}
                aria-pressed={y === year}
                onClick={() => setYear(y)}
              >
                {y}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="chips" role="group" aria-label="Что показать">
        <button
          type="button"
          aria-pressed={!habit}
          onClick={() => setOnly(null)}
        >
          {!habit && <Icon name="check" />}
          Весь день
        </button>
        {planner.habits.map((h) => (
          <button
            type="button"
            key={h.id}
            className="tinted"
            style={color(h.color)}
            aria-pressed={h.id === habit?.id}
            onClick={() => setOnly(h.id)}
          >
            <i className="dot" />
            {h.name}
          </button>
        ))}
      </div>
      <p className="muted year-tip">
        Чем темнее день, тем больше сделано. Точка отмечает тренировку, нажатие
        открывает день: там можно добавить дела и отметить привычки.
      </p>
      <div
        ref={months}
        className="year tinted"
        style={color(habit?.color ?? 'var(--accent)')}
      >
        {Array.from({ length: 12 }, (_, month) => (
          <MonthCard
            key={month}
            planner={planner}
            year={year}
            month={month}
            today={today}
            only={habit?.id}
          />
        ))}
      </div>
    </>
  );
}
