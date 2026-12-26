import { useState } from 'react';
import {
  countedLabel,
  countedLabels,
  foodWeek,
  nutrientLabel,
  NUTRIENTS,
  type FoodDay,
  type Nutrients,
  type Planner,
} from '@/entities/planner/index.ts';
import {
  addDays,
  counted,
  fullDate,
  mondayOf,
  weekdayShort,
  weekLabel,
} from '@/shared/lib/index.ts';
import {
  AsTable,
  Columns,
  Legend,
  Segment,
  WeekSwitch,
} from '@/shared/ui/index.ts';

interface Props {
  planner: Planner;
  day: string;
  today: string;
  onWeek: (day: string) => void;
  onDay: (day: string) => void;
}

// The week of the chosen day. Days without entries are named and never counted as zero.
export default function FoodWeek(props: Props) {
  const { planner, day, today, onWeek } = props;
  const [metric, setMetric] = useState<keyof Nutrients>('kcal');
  const { days, total, average, recorded, empty } = foodWeek(
    planner,
    day,
    today,
  );
  const ahead = days.length - recorded - empty;
  const isNow = mondayOf(day) === mondayOf(today);
  const hasTarget = days.some(({ targets }) => targets[metric] !== null);
  const next = addDays(day, 7);
  const show = (value: number) => nutrientLabel(metric, value);

  const textOf = ({ day: date, total: value, targets }: FoodDay) => {
    if (!value) return date > today ? 'Ahead' : 'No entries';
    const target = targets[metric];
    return target === null
      ? show(value[metric])
      : `${show(value[metric])} of ${show(target)}`;
  };
  return (
    <section className="card food-week" aria-label="Week">
      <div className="card-top">
        <h2>Week</h2>
        <WeekSwitch
          label={isNow ? 'This week' : weekLabel(day)}
          onPrevious={() => onWeek(addDays(day, -7))}
          onReset={() => onWeek(today)}
          onNext={() => onWeek(next < today ? next : today)}
          nextDisabled={isNow}
        />
      </div>
      {average ? (
        <>
          <dl>
            <div>
              <dt>Sum of the entries, {counted(recorded, 'day')}</dt>
              <dd>{countedLabel(total)}</dd>
            </div>
            <div>
              <dt>
                Average over{' '}
                {recorded === 1
                  ? 'the 1 day with entries'
                  : `the ${recorded} days with entries`}
              </dt>
              <dd>{countedLabel(average)}</dd>
            </div>
          </dl>
          <p className="muted">
            {[
              empty > 0 &&
                `${counted(empty, 'day')} without entries, not counted.`,
              ahead > 0 && `${counted(ahead, 'day')} still ahead.`,
            ]
              .filter(Boolean)
              .join(' ')}
          </p>
          <Segment
            label="What the chart shows"
            options={NUTRIENTS}
            value={metric}
            onChange={setMetric}
          />
          <Columns
            key={`${mondayOf(day)}:${metric}`}
            label="Days of the week"
            scale={show}
            columns={days.map((one) => ({
              id: one.day,
              name: weekdayShort(one.day),
              title: fullDate(one.day),
              value: one.total && one.total[metric],
              plan: one.targets[metric] ?? undefined,
              text: textOf(one),
              isCurrent: one.day === day,
              isOff: one.day > today,
            }))}
            onOpen={({ id }) => id && props.onDay(id)}
          >
            {hasTarget ? (
              <Legend names={['Target', 'Written down']} />
            ) : (
              <p>Choose a column to open its day.</p>
            )}
          </Columns>
          <AsTable
            label="The week by days"
            head={['Day', 'Calories', 'Protein', 'Fat', 'Carbs']}
            rows={days.map(({ day: date, total: value }) => {
              const labels = value && countedLabels(value);
              return [
                fullDate(date),
                labels ? labels.kcal : date > today ? 'Ahead' : 'No entries',
                labels?.protein ?? '',
                labels?.fat ?? '',
                labels?.carbs ?? '',
              ];
            })}
          />
        </>
      ) : (
        <p className="muted">
          No entries in this week. It only means that nothing was written down.
        </p>
      )}
    </section>
  );
}
