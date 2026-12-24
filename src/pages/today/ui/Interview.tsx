import { startedSkills, type Planner } from '@/entities/planner/index.ts';
import { dayAndMonth, daysBetween, isDay, plural } from '@/shared/lib/index.ts';

interface Props {
  planner: Planner;
  today: string;
  onChange: (day: string | null) => void;
}

export default function Interview({ planner, today, onChange }: Props) {
  const { interview } = planner;
  const input = (
    <input
      type="date"
      aria-label="Дата собеседования"
      min={today}
      value={interview ?? ''}
      onChange={(event) => {
        const { value } = event.target;
        onChange(isDay(value) ? value : null);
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
