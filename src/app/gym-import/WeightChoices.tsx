import type { WeightChoice } from '@/entities/planner/index.ts';
import { fullDate } from '@/shared/lib/index.ts';
import { Segment } from '@/shared/ui/index.ts';

const LEAVE = 0; // no weight is 0

interface Props {
  rows: WeightChoice[];
  chosen: Record<string, number | null>; // by the day
  onChange: (date: string, kg: number | null) => void;
}

// A day has one weight. In kilograms, as in the files.
export default function WeightChoices({ rows, chosen, onChange }: Props) {
  return (
    <section aria-label="Different weights for one day">
      <h3>Different weights for one day</h3>
      <ul className="gym-choices">
        {rows.map(({ date, now, offers }) => (
          <li key={date} className="gym-choice">
            <div>
              <b>{fullDate(date)}</b>
              <span>
                {now === null ? 'The files differ.' : `Now it is ${now} kg.`}
              </span>
            </div>
            <Segment
              label={`Weight of ${fullDate(date)}`}
              options={[
                [LEAVE, now === null ? 'None' : `Keep ${now} kg`],
                ...offers.map((kg) => [kg, `${kg} kg`] as const),
              ]}
              value={chosen[date] ?? LEAVE}
              onChange={(kg) => onChange(date, kg === LEAVE ? null : kg)}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
