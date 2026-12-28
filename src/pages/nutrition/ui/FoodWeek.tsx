import { useState } from 'react';
import {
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
import { Columns, Icon, Legend, Segment } from '@/shared/ui/index.ts';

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
  const [isTable, setTable] = useState(false);
  const { days, total, average, recorded } = foodWeek(planner, day, today);
  const isNow = mondayOf(day) === mondayOf(today);
  const hasTarget = days.some(({ targets }) => targets[metric] !== null);
  const next = addDays(day, 7);
  const show = (value: number) => nutrientLabel(metric, value);
  const numberOf = (value: number) => show(value).split(' ')[0];
  const unit = metric === 'kcal' ? 'kcal' : 'g';

  const textOf = ({ day: date, total: value, targets }: FoodDay) => {
    if (!value) return date > today ? 'Ahead' : 'No entries';
    const target = targets[metric];
    return target === null
      ? show(value[metric])
      : `${show(value[metric])} of ${show(target)}`;
  };
  return (
    <section
      className="card food-week"
      aria-label="Week"
      data-table={isTable || undefined}
      data-target={hasTarget || undefined}
    >
      <div className="card-top">
        <h2>{isNow ? 'This week' : weekLabel(day)}</h2>
        <div className="food-arrows">
          <button
            type="button"
            className="icon-button"
            aria-label="Previous week"
            onClick={() => onWeek(addDays(day, -7))}
          >
            <Icon name="chevron-left" />
          </button>
          <button
            type="button"
            className="icon-button"
            aria-label="Next week"
            disabled={isNow}
            onClick={() => onWeek(next < today ? next : today)}
          >
            <Icon name="chevron-right" />
          </button>
        </div>
      </div>
      {average ? (
        <>
          <p className="food-kcal">
            <b>{numberOf(total[metric])}</b> {unit}
          </p>
          <p className="food-average">
            {counted(recorded, 'day')} logged
            {/* Of one day it would be the same number again. */}
            {recorded > 1 && ` · ${show(average[metric])} daily average`}
          </p>
          {isTable ? (
            <table>
              <thead>
                <tr>
                  {['Day', 'kcal', 'Protein', 'Fat', 'Carbs'].map((name) => (
                    <th scope="col" key={name}>
                      {name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {days.map(({ day: date, total: value }) => (
                  <tr key={date}>
                    <th scope="row" aria-label={fullDate(date)}>
                      {weekdayShort(date)}
                    </th>
                    {value ? (
                      Object.entries(countedLabels(value)).map(
                        ([name, label]) => <td key={name}>{label}</td>,
                      )
                    ) : (
                      <td colSpan={4}>
                        {date > today ? 'Ahead' : 'No entries'}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <>
              <Segment
                label="What the chart shows"
                options={NUTRIENTS}
                value={metric}
                onChange={setMetric}
              />
              <Columns
                key={`${mondayOf(day)}:${metric}`}
                label="Days of the week"
                columns={days.map((one) => ({
                  id: one.day,
                  name: weekdayShort(one.day),
                  title: fullDate(one.day),
                  value: one.total && one.total[metric],
                  plan: one.targets[metric] ?? undefined,
                  text: textOf(one),
                  mark: one.total ? numberOf(one.total[metric]) : undefined,
                  isCurrent: one.day === day,
                  isOff: one.day > today,
                }))}
                onOpen={({ id }) => id && props.onDay(id)}
              >
                {hasTarget && <Legend names={['Target', 'Written down']} />}
              </Columns>
            </>
          )}
          <button
            type="button"
            className="add"
            onClick={() => setTable(!isTable)}
          >
            <Icon name="calendar-days" />
            {isTable ? 'Show chart' : 'Show as a table'}
          </button>
        </>
      ) : (
        <p className="food-empty">
          Your weekly chart will appear after your first entry.
        </p>
      )}
    </section>
  );
}
