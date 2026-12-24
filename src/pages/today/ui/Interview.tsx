import {
  changePlanner,
  startedSkills,
  type Planner,
} from '@/entities/planner/index.ts';
import { dayAndMonth, daysBetween, isDay, plural } from '@/shared/lib/index.ts';

interface Props {
  interview: string | null;
  planner: Planner;
  today: string;
}

export default function Interview({ interview, planner, today }: Props) {
  const input = (
    <input
      type="date"
      aria-label="Дата собеседования"
      min={today}
      value={interview ?? ''}
      onChange={(event) => {
        const { value } = event.target;
        changePlanner((p) => ({
          ...p,
          interview: isDay(value) ? value : null,
        }));
      }}
    />
  );
  if (!interview || interview < today)
    return <label className="interview-date">Дата собеседования{input}</label>;

  const left = daysBetween(today, interview);
  const started = startedSkills(planner).slice(0, 4);
  return (
    <section className="note">
      <p className="hand">
        {left === 0
          ? 'Собеседование сегодня'
          : `${left} ${plural(left, 'день', 'дня', 'дней')} до собеседования`}
      </p>
      <p>
        {started.length > 0
          ? `Начато и не закончено: ${started.join(', ')}.`
          : 'Начатые темы закончены.'}
      </p>
      <label>
        {dayAndMonth(interview)}
        {input}
      </label>
    </section>
  );
}
