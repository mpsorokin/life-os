import type { RepeatRule } from '@/entities/planner/index.ts';
import { addDays, isSame, mondayOf } from '@/shared/lib/index.ts';
import type { Plan } from './quickEntry.ts';

interface Props {
  plan: Plan;
  rule: RepeatRule | undefined;
  today: string;
  onChange: (plan: Plan) => void;
}

// When to do it: a day with an hour, a week or the inbox
export function PlanFields({ plan, rule, today, onChange }: Props) {
  const { date, time } = plan;
  const monday = mondayOf(today);
  const onDay = (day: string): Plan => ({ date: day, time, week: null });
  const inWeek = (week: string): Plan => ({ date: null, time: null, week });
  // A series starts on a day. Only one of any day of the week starts with a week.
  const hasWeeks = !rule || (rule.unit === 'week' && !rule.days);
  const ways: [name: string, plan: Plan][] = [
    ['Today', onDay(today)],
    ['Tomorrow', onDay(addDays(today, 1))],
    ...(hasWeeks
      ? ([
          ['This week', inWeek(monday)],
          ['Next week', inWeek(addDays(monday, 7))],
        ] satisfies [string, Plan][])
      : []),
  ];
  if (!rule) ways.push(['Inbox', { date: null, time: null, week: null }]);
  return (
    <>
      <div className="pills">
        {ways.map(([name, way]) => (
          <button
            type="button"
            key={name}
            aria-pressed={isSame(way, plan)}
            onClick={() => onChange(way)}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="form form-pair">
        <label>
          Day
          <input
            type="date"
            value={date ?? ''}
            onChange={({ target: { value } }) => {
              if (value) onChange(onDay(value));
              else if (!rule) onChange({ date: null, time: null, week: null });
            }}
          />
        </label>
        <label>
          Time
          <input
            type="time"
            value={time ?? ''}
            onChange={({ target: { value } }) =>
              onChange({ ...onDay(date ?? today), time: value || null })
            }
          />
        </label>
      </div>
    </>
  );
}
