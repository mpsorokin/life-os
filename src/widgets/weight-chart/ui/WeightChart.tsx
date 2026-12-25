import { weightLabel, type WeightUnit } from '@/entities/account/index.ts';
import type { WeightPoint } from '@/entities/planner/index.ts';
import {
  dayAndMonthShort,
  fullDate,
  fullDateShort,
} from '@/shared/lib/index.ts';
import { LineChart } from '@/shared/ui/index.ts';

const MARGIN = 0.4; // kg above and below

// The 7-day average as a line and single measurements as dots
export function WeightChart(props: {
  points: WeightPoint[];
  units: WeightUnit;
}) {
  const { points } = props;
  const kilos = (kg: number) => weightLabel(kg, props.units);
  // A year may begin and end on the same date, so its ends need the year too.
  const isLong = points[0]?.day.slice(0, 4) !== points.at(-1)?.day.slice(0, 4);
  const nameOf = isLong ? fullDateShort : dayAndMonthShort;
  return (
    <LineChart
      label="Weight"
      margin={MARGIN}
      scale={kilos}
      points={points.map(({ day, kg, average }) => ({
        id: day,
        name: nameOf(day),
        line: average,
        dot: kg,
        text: (
          <>
            <b>{average === null ? 'No data' : kilos(average)}</b> on average
            {kg !== undefined && `, measured ${kilos(kg)}`}, {fullDate(day)}
          </>
        ),
      }))}
    >
      <p className="legend">
        <i data-line="" />
        7-day average
        <i data-dot="" />
        Measured
      </p>
    </LineChart>
  );
}
