import { useState } from 'react';
import {
  formatWeight,
  weightChange,
  weightLabel,
  type WeightUnit,
} from '@/entities/account/index.ts';
import {
  lastWeighing,
  weightWeek,
  type Planner,
} from '@/entities/planner/index.ts';
import { WeightForm } from '@/features/record-weight/index.ts';
import {
  addDays,
  counted,
  dayAndMonthShort,
  fullDate,
} from '@/shared/lib/index.ts';
import { Segment } from '@/shared/ui/index.ts';

const WEEKS_AGO = [
  [1, 'Last week'],
  [4, '4 weeks ago'],
] as const;

const daysLabel = ({ from, to }: { from: string; to: string }) =>
  `${dayAndMonthShort(from)} – ${dayAndMonthShort(to)}`;

interface Props {
  fieldId: string;
  planner: Planner;
  units: WeightUnit;
  day: string;
  today: string;
  invalidDay: boolean;
  onDay: (day: string) => void;
}

// The weight of the chosen day to write down, the last one and the average
export default function WeightNow(props: Props) {
  const { planner, units, day, today } = props;
  const [weeks, setWeeks] = useState<(typeof WEEKS_AGO)[number][0]>(4);
  const last = lastWeighing(planner);
  const now = weightWeek(planner, today);
  const before = weightWeek(planner, addDays(today, -7 * weeks));

  return (
    <section className="card weight-now" aria-label="Weight">
      <h2>{day === today ? 'Today' : fullDate(day)}</h2>
      <WeightForm
        key={`${day}:${units}`}
        id={props.fieldId}
        day={day}
        saved={planner.weights[day]}
        units={units}
        disabled={props.invalidDay}
        canDelete
      />
      {day !== today && (
        <button
          type="button"
          className="add"
          onClick={() => props.onDay(today)}
        >
          Back to today
        </button>
      )}
      <h3>Last measurement</h3>
      <p className="weight-last">
        {last ? (
          <>
            <b>{weightLabel(last.kg, units)}</b>, {fullDate(last.day)}
          </>
        ) : (
          'Nothing is written down yet'
        )}
      </p>
      <h3>7-day average</h3>
      <p className="weight-value">
        <b>{now.average === null ? '–' : formatWeight(now.average, units)}</b>
        {now.average !== null && ` ${units}`}
      </p>
      <p className="muted">
        {now.count > 0 ? counted(now.count, 'measurement') : 'No measurements'},{' '}
        {daysLabel(now)}.
      </p>
      {now.average !== null && (
        <>
          <Segment
            label="Compare with"
            options={WEEKS_AGO}
            value={weeks}
            onChange={setWeeks}
          />
          <p className="muted" role="status">
            {before.average === null
              ? `No comparison: nothing was measured on ${daysLabel(before)}, ${counted(weeks, 'week')} before.`
              : `${weightChange(now.average, before.average, units)} from the average of ${daysLabel(before)}, ${counted(weeks, 'week')} before: ${weightLabel(before.average, units)}, ${counted(before.count, 'measurement')}.`}
          </p>
        </>
      )}
    </section>
  );
}
