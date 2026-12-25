import { useState, type PointerEvent } from 'react';
import { weightLabel, type WeightUnit } from '@/entities/account/index.ts';
import { dayAndMonthShort, fullDate } from '@/shared/lib/index.ts';
import type { WeightPoint } from '../model/lifestyle.ts';

const MARGIN = 0.4; // kg above and below

// The 7-day average as a line and single measurements as dots
export default function WeightChart(props: {
  points: WeightPoint[];
  units: WeightUnit;
}) {
  const { points, units } = props;
  const [at, setAt] = useState<number | null>(null);
  const all = points.flatMap(({ kg, average }) =>
    [kg, average].filter((value) => typeof value === 'number'),
  );
  const low = Math.min(...all) - MARGIN;
  const high = Math.max(...all) + MARGIN;
  const x = (i: number) =>
    points.length > 1 ? (i / (points.length - 1)) * 100 : 50;
  const y = (kg: number) => ((high - kg) / (high - low)) * 100;
  // A gap in the measurements is a gap in the line.
  const line = points
    .map(({ average }, i) =>
      average === null
        ? ''
        : `${typeof points[i - 1]?.average === 'number' ? 'L' : 'M'}${x(i)} ${y(average)}`,
    )
    .join('');
  const follow = (event: PointerEvent<HTMLDivElement>) => {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const share = Math.min(Math.max((event.clientX - left) / width, 0), 1);
    setAt(Math.round(share * (points.length - 1)));
  };
  const pointed = at === null ? undefined : points[at];
  const [first, last] = [points[0], points.at(-1)];
  return (
    <div className="line-chart">
      <div className="columns-top">
        {pointed ? (
          <p>
            <b>
              {pointed.average === null
                ? 'No data'
                : weightLabel(pointed.average, units)}
            </b>{' '}
            on average
            {pointed.kg !== undefined &&
              `, measured ${weightLabel(pointed.kg, units)}`}
            , {fullDate(pointed.day)}
          </p>
        ) : (
          <p className="legend">
            <i data-line="" />
            7-day average
            <i data-dot="" />
            Measured
          </p>
        )}
      </div>
      <div
        className="line-plot"
        role="img"
        aria-label={`Weight, from ${weightLabel(Math.min(...all), units)} to ${weightLabel(Math.max(...all), units)}`}
        onPointerMove={follow}
        onPointerDown={follow}
        onPointerLeave={() => setAt(null)}
      >
        <span className="columns-most">{weightLabel(high, units)}</span>
        <span className="columns-most line-low">{weightLabel(low, units)}</span>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          <path d={line} />
        </svg>
        {points.map(
          ({ day, kg }, i) =>
            kg !== undefined && (
              <i key={day} style={{ left: `${x(i)}%`, top: `${y(kg)}%` }} />
            ),
        )}
        {at !== null && <u style={{ left: `${x(at)}%` }} />}
      </div>
      <p className="line-ends">
        <span>{first && dayAndMonthShort(first.day)}</span>
        <span>{last && dayAndMonthShort(last.day)}</span>
      </p>
    </div>
  );
}
