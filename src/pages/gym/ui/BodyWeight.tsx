import { Link } from 'react-router';
import {
  weightLabel,
  weightChange,
  type WeightUnit,
} from '@/entities/account/index.ts';
import {
  weightLine,
  type DayRange,
  type Planner,
} from '@/entities/planner/index.ts';
import { PATHS, pathTo } from '@/shared/config/index.ts';
import { counted, fullDateShort } from '@/shared/lib/index.ts';
import { Fold, Icon } from '@/shared/ui/index.ts';
import { WeightChart } from '@/widgets/weight-chart/index.ts';
import { periodLabel, weightStats } from '../model/dashboard.ts';

interface Props {
  planner: Planner;
  range: DayRange;
  units: WeightUnit;
  today: string;
}

export default function BodyWeight({ planner, range, units, today }: Props) {
  const { entries, first, last } = weightStats(planner, range);
  return (
    <section className="card gym-weight" aria-label="Weight history">
      <div className="card-top">
        <h2>
          <Link to={PATHS.weight}>
            <Icon name="scale" /> Body weight
          </Link>
        </h2>
        <Link className="add" to={pathTo.weight(today)}>
          Log weight <Icon name="arrow-right" />
        </Link>
      </div>
      <p className="gym-dates">{periodLabel(range)}</p>
      {last && first ? (
        <>
          <div className="gym-weighing">
            <div>
              <b>{weightLabel(last.kg, units)}</b>
              <span>{fullDateShort(last.day)}</span>
            </div>
            {last !== first && (
              <div>
                <strong>{weightChange(last.kg, first.kg, units)}</strong>
                <span>since {fullDateShort(first.day)}</span>
              </div>
            )}
          </div>
          {first !== last && (
            <WeightChart
              key={first.day + last.day}
              units={units}
              points={weightLine(planner, { from: first.day, to: last.day })}
            />
          )}
          <Fold title={counted(entries.length, 'measurement')}>
            {() => (
              <ul>
                {[...entries].reverse().map(({ day, kg }) => (
                  <li key={day}>
                    <Link to={pathTo.weight(day)}>
                      <span>{fullDateShort(day)}</span>
                      <b>{weightLabel(kg, units)}</b>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Fold>
        </>
      ) : (
        <p className="muted">
          No measurements in this period. Log your weight to track your 7-day
          average.
        </p>
      )}
    </section>
  );
}
