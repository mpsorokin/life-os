import { useState } from 'react';
import { Link } from 'react-router';
import { weightLabel, type WeightUnit } from '@/entities/account/index.ts';
import {
  weighings,
  weightAverage,
  type DayRange,
  type Planner,
} from '@/entities/planner/index.ts';
import { fullDate, fullDateShort } from '@/shared/lib/index.ts';
import { DataTable, Icon } from '@/shared/ui/index.ts';

const SHOWN = 14; // until all of them are asked for

interface Props {
  planner: Planner;
  units: WeightUnit;
  range: DayRange;
  linkTo: (day: string) => string;
}

// The numbers of the chart, the latest first. Older ones than its period are there too.
export default function Measurements(props: Props) {
  const { planner, units, range } = props;
  const [isAll, setAll] = useState(false);
  const all = weighings(planner).reverse();
  const inPeriod = all.filter(({ day }) => day >= range.from);
  const shown = isAll ? all : inPeriod.slice(0, SHOWN);
  return (
    <section className="card" aria-label="Measurements">
      <div className="card-top">
        <h2>Measurements</h2>
        <span>{inPeriod.length} in the period</span>
      </div>
      {shown.length > 0 ? (
        <DataTable
          label="Measurements, table"
          head={['Day', 'Weight', '7-day average', 'Edit']}
          rows={shown.map(({ day, kg }) => [
            fullDateShort(day),
            weightLabel(kg, units),
            weightLabel(weightAverage(planner, day) ?? kg, units),
            <Link
              key="edit"
              className="icon-button"
              aria-label={`Edit ${fullDate(day)}`}
              to={props.linkTo(day)}
            >
              <Icon name="pencil" />
            </Link>,
          ])}
        />
      ) : (
        <p className="muted">
          {all.length > 0
            ? 'Nothing was measured in this period.'
            : 'Write down the first one, and it will be here.'}
        </p>
      )}
      {shown.length < all.length && (
        <button type="button" className="add" onClick={() => setAll(true)}>
          Show all: {all.length}
        </button>
      )}
    </section>
  );
}
