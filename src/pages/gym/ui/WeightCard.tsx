import { useState, type CSSProperties, type SubmitEvent } from 'react';
import {
  changePlanner,
  changeWithUndo,
  setWeight,
  weightAverage,
  type Planner,
} from '@/entities/planner/index.ts';
import { addDays, dayAndMonth, isDay } from '@/shared/lib/index.ts';
import { formatKg, parseKg, weightChart } from '../model/weight.ts';

const percent = (share: number) => `${share * 100}%`;
const bottom = (share: number): CSSProperties => ({ bottom: percent(share) });

function WeightForm({ day, saved }: { day: string; saved?: number }) {
  const [text, setText] = useState(saved ? formatKg(saved) : '');
  const kg = parseKg(text);
  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (kg !== null) changePlanner((p) => setWeight(p, day, kg));
  };
  return (
    <form onSubmit={submit}>
      <input
        inputMode="decimal"
        aria-label="Weight, kg"
        placeholder="Weight, kg"
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <button
        type="submit"
        className="btn dark"
        disabled={kg === null || kg === saved}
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
  const [picked, setPicked] = useState<string | null>(null);
  const day = picked ?? today;
  const saved = planner.weights[day];
  const average = weightAverage(planner, today);
  const before = weightAverage(planner, addDays(today, -28));
  const chart = weightChart(planner, today);

  return (
    <section className="card weight">
      <div className="weight-now">
        <h2>Weight</h2>
        <p className="weight-value">
          <b>{average === null ? '–' : formatKg(average)}</b>
          {average !== null && ' kg'}
        </p>
        <p className="muted">
          7-day average
          {average !== null &&
            before !== null &&
            `, ${average < before ? 'down' : 'up'} ${formatKg(Math.abs(average - before))} in 4 weeks`}
        </p>
        <input
          type="date"
          aria-label="Day of weighing"
          max={today}
          value={day}
          onChange={({ target: { value } }) =>
            setPicked(isDay(value) && value < today ? value : null)
          }
        />
        <WeightForm key={`${day}:${saved}`} day={day} saved={saved} />
      </div>
      {chart && (
        <div
          className="weight-chart"
          role="img"
          aria-label={`Weight over 6 weeks: from ${formatKg(chart.min.value)} to ${formatKg(chart.max.value)} kg`}
        >
          <span style={bottom(chart.max.y)}>{formatKg(chart.max.value)}</span>
          <span style={bottom(chart.min.y)}>{formatKg(chart.min.value)}</span>
          <div>
            {chart.points.map((point) => (
              <i key={point.day} style={{ left: percent(point.x) }}>
                {point.value !== undefined && (
                  <em
                    title={`${dayAndMonth(point.day)}: ${formatKg(point.value)} kg`}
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
