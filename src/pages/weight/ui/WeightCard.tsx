import { useState, type CSSProperties, type SubmitEvent } from 'react';
import {
  changePlanner,
  changeWithUndo,
  setWeight,
  weightAverage,
  type Planner,
} from '@/entities/planner/index.ts';
import {
  formatWeight,
  parseWeight,
  profileStore,
  weightLabel,
  type WeightUnit,
} from '@/entities/account/index.ts';
import {
  addDays,
  dayAndMonth,
  isDay,
  useStoredValue,
} from '@/shared/lib/index.ts';
import { weightChart } from '../model/weight.ts';

const percent = (share: number) => `${share * 100}%`;
const bottom = (share: number): CSSProperties => ({ bottom: percent(share) });

function WeightForm(props: { day: string; saved?: number; units: WeightUnit }) {
  const { day, saved, units } = props;
  const before = saved ? formatWeight(saved, units) : '';
  const [text, setText] = useState(before);
  const kg = parseWeight(text, units);
  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (kg !== null) changePlanner((p) => setWeight(p, day, kg));
  };
  return (
    <form onSubmit={submit}>
      <input
        inputMode="decimal"
        aria-label={`Weight, ${units}`}
        placeholder={`Weight, ${units}`}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <button
        type="submit"
        className="btn dark"
        disabled={kg === null || formatWeight(kg, units) === before}
      >
        {saved ? 'Update' : 'Record'}
      </button>
      {saved !== undefined && (
        <button
          type="button"
          className="add"
          onClick={() =>
            changeWithUndo(
              (p) => setWeight(p, day, null),
              `Weight for ${dayAndMonth(day)} deleted`,
            )
          }
        >
          Delete the entry
        </button>
      )}
    </form>
  );
}

export default function WeightCard(props: { planner: Planner; today: string }) {
  const { planner, today } = props;
  const { units } = useStoredValue(profileStore);
  const [picked, setPicked] = useState<string | null>(null);
  const day = picked ?? today;
  const saved = planner.weights[day];
  const average = weightAverage(planner, today);
  const before = weightAverage(planner, addDays(today, -28));
  const chart = weightChart(planner, today);

  return (
    <section className="card weight">
      <div className="weight-now">
        <h2>7-day average</h2>
        <p className="weight-value">
          <b>{average === null ? '–' : formatWeight(average, units)}</b>
          {average !== null && ` ${units}`}
        </p>
        {average !== null && before !== null && (
          <p className="muted">
            {average < before ? 'Down' : 'Up'}{' '}
            {formatWeight(Math.abs(average - before), units)} in 4 weeks
          </p>
        )}
        <input
          type="date"
          aria-label="Day of weighing"
          max={today}
          value={day}
          onChange={({ target: { value } }) =>
            setPicked(isDay(value) && value < today ? value : null)
          }
        />
        <WeightForm
          key={`${day}:${saved}:${units}`}
          day={day}
          saved={saved}
          units={units}
        />
      </div>
      {chart && (
        <div
          className="weight-chart"
          role="img"
          aria-label={`Weight over 6 weeks: from ${formatWeight(chart.min.value, units)} to ${weightLabel(chart.max.value, units)}`}
        >
          <span style={bottom(chart.max.y)}>
            {formatWeight(chart.max.value, units)}
          </span>
          <span style={bottom(chart.min.y)}>
            {formatWeight(chart.min.value, units)}
          </span>
          <div>
            {chart.points.map((point) => (
              <i key={point.day} style={{ left: percent(point.x) }}>
                {point.value !== undefined && (
                  <em
                    title={`${dayAndMonth(point.day)}: ${weightLabel(point.value, units)}`}
                    style={bottom(point.valueY)}
                  />
                )}
                {point.averageY !== null && (
                  <u style={bottom(point.averageY)} />
                )}
              </i>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
