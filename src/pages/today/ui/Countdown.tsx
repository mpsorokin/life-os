import {
  changePlanner,
  startedSkills,
  type Planner,
} from '@/entities/planner/index.ts';
import {
  counted,
  dayAndMonth,
  daysBetween,
  isDay,
} from '@/shared/lib/index.ts';

interface Props {
  planner: Planner;
  today: string;
}

// Without a date the card stays off Today (TodayPage.tsx).
export default function Countdown({ planner, today }: Props) {
  const { interview } = planner;
  if (!interview) return null;
  const left = daysBetween(today, interview);
  const started = startedSkills(planner).slice(0, 4);
  return (
    <section className="note" aria-label="Countdown">
      <p className="hand">
        {left === 0
          ? 'The interview is today'
          : `${counted(left, 'day')} until the interview`}
      </p>
      <p>
        {started.length > 0
          ? `Started but not finished: ${started.join(', ')}.`
          : 'Everything you started is finished.'}
      </p>
      <label>
        {dayAndMonth(interview)}
        <input
          type="date"
          aria-label="Interview date"
          min={today}
          value={interview}
          onChange={({ target: { value } }) => {
            // An unfinished date is empty, and the card would go away.
            if (isDay(value))
              changePlanner((p) => ({ ...p, interview: value }));
          }}
        />
      </label>
    </section>
  );
}
