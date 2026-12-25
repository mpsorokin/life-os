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
  interview: string | null;
  planner: Planner;
  today: string;
}

export default function Interview({ interview, planner, today }: Props) {
  const input = (
    <input
      type="date"
      aria-label="Interview date"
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
    return <label className="interview-date">Interview date{input}</label>;

  const left = daysBetween(today, interview);
  const started = startedSkills(planner).slice(0, 4);
  return (
    <section className="note">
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
        {input}
      </label>
    </section>
  );
}
