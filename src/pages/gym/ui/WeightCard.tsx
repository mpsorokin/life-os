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
        aria-label="Вес, кг"
        placeholder="Вес, кг"
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <button
        type="submit"
        className="btn dark"
        disabled={kg === null || kg === saved}
      >
        {saved ? 'Обновить' : 'Записать'}
      </button>
      {saved !== undefined && (
        <button
          type="button"
          className="add"
          onClick={() =>
            changeWithUndo(
              (p) => setWeight(p, day, null),
              `Вес за ${dayAndMonth(day)} удалён`,
            )
          }
        >
          Удалить запись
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
        <h2>Вес</h2>
        <p className="weight-value">
          <b>{average === null ? '–' : formatKg(average)}</b>
          {average !== null && ' кг'}
        </p>
        <p className="muted">
          среднее за 7 дней
          {average !== null &&
            before !== null &&
            `, ${average < before ? 'минус' : 'плюс'} ${formatKg(Math.abs(average - before))} за 4 недели`}
        </p>
        <input
          type="date"
          aria-label="День взвешивания"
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
          aria-label={`Вес за 6 недель: от ${formatKg(chart.min.value)} до ${formatKg(chart.max.value)} кг`}
        >
          <span style={bottom(chart.max.y)}>{formatKg(chart.max.value)}</span>
          <span style={bottom(chart.min.y)}>{formatKg(chart.min.value)}</span>
          <div>
            {chart.points.map((point) => (
              <i key={point.day} style={{ left: percent(point.x) }}>
                {point.value !== undefined && (
                  <em
                    title={`${dayAndMonth(point.day)}: ${formatKg(point.value)} кг`}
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
