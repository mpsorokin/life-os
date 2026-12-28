import {
  countedLabels,
  foodOn,
  foodTotal,
  foodWeek,
  gramsLabel,
  hasTargets,
  nutrientLabel,
  NUTRIENTS,
  nutrientsIn,
  portionLabel,
  scaled,
  targetsLabel,
  targetsOn,
  type FoodLog,
  type FoodWeek,
  type Nutrients,
  type Planner,
} from '@/entities/planner/index.ts';
import {
  counted,
  dayAndMonthShort,
  fullDate,
  timeLabel,
  weekdayShort,
  weekLabel,
} from '@/shared/lib/index.ts';
import { picturesOf } from '../model/pictures.ts';
import FoodPicture from './FoodPicture.tsx';
import './foodSheet.css';

interface Props {
  planner: Planner;
  day: string;
  today: string;
}

const Numbers = ({ of }: { of: Nutrients }) =>
  Object.entries(countedLabels(of)).map(([name, label]) => (
    <td key={name}>{label}</td>
  ));

const Names = () =>
  ['kcal', 'Protein', 'Fat', 'Carbs'].map((name) => (
    <th scope="col" key={name}>
      {name}
    </th>
  ));

// The chosen day and its week on paper. On the screen it is hidden, and it is always
// there, so that the print command of the browser gives the same as the button.
export default function FoodSheet({ planner, day, today }: Props) {
  const logs = foodOn(planner, day);
  const targets = targetsOn(planner, day);
  const total = foodTotal(logs);
  const week = foodWeek(planner, day, today);
  // If only this day was written down, the week would be its numbers again.
  const hasWeek = week.recorded > (logs.length > 0 ? 1 : 0);
  return (
    <article className="food-sheet" hidden>
      <header>
        <p>Nutrition</p>
        <h1>
          {weekdayShort(day)}, {fullDate(day)}
        </h1>
      </header>
      {logs.length > 0 ? (
        <>
          <section className="sheet-total">
            <p>
              <b>{countedLabels(total).kcal}</b>
              {targets.kcal !== null && ` of ${targets.kcal}`} kcal
            </p>
            <div className="sheet-pictures">
              {picturesOf(logs).map((src) => (
                <img key={src} src={src} alt="" />
              ))}
            </div>
            <dl>
              {NUTRIENTS.filter(([name]) => name !== 'kcal').map(
                ([name, title]) => (
                  <div key={name} data-of={title}>
                    <dt>{title}</dt>
                    <dd>
                      {nutrientLabel(name, total[name])}
                      {targets[name] !== null && (
                        <small> of {targets[name]} g</small>
                      )}
                    </dd>
                  </div>
                ),
              )}
            </dl>
          </section>
          <SheetJournal logs={logs} total={total} />
        </>
      ) : (
        <p className="sheet-none">
          Nothing logged for this day.
          {hasTargets(targets) && ` Targets: ${targetsLabel(targets)}.`}
        </p>
      )}
      {hasWeek && week.average && (
        <SheetWeek week={week} average={week.average} day={day} today={today} />
      )}
    </article>
  );
}

// Every entry with its numbers, and what a meal was made of under its name
function SheetJournal(props: { logs: readonly FoodLog[]; total: Nutrients }) {
  const { logs, total } = props;
  return (
    <section>
      <h2>Journal</h2>
      <table>
        <thead>
          <tr>
            <th scope="col">{counted(logs.length, 'entry', 'entries')}</th>
            <th scope="col">Amount</th>
            <Names />
          </tr>
        </thead>
        {logs.map((log) => (
          <tbody key={log.id}>
            <tr>
              <th scope="row">
                <div className="sheet-food">
                  <FoodPicture
                    kind={log.kind}
                    id={log.kind === 'meal' ? log.mealId : log.ingredientId}
                    name={log.name}
                  />
                  <span>
                    {log.name}
                    {log.time && <small>{timeLabel(log.time)}</small>}
                  </span>
                </div>
              </th>
              <td>{portionLabel(log)}</td>
              <Numbers of={foodTotal([log])} />
            </tr>
            {log.kind === 'meal' &&
              scaled(log.parts, log.servings).map((part) => (
                <tr key={part.ingredientId} className="sheet-part">
                  <th scope="row">{part.name}</th>
                  <td>{gramsLabel(part.grams)}</td>
                  <Numbers of={nutrientsIn(part.per100, part.grams)} />
                </tr>
              ))}
          </tbody>
        ))}
        <tbody className="sheet-sum">
          <tr>
            <th scope="row" colSpan={2}>
              Total
            </th>
            <Numbers of={total} />
          </tr>
        </tbody>
      </table>
    </section>
  );
}

interface WeekProps {
  week: FoodWeek;
  average: Nutrients;
  day: string;
  today: string;
}

// The chart and the table of the week in one: a bar of calories in every row, with a
// line where the target of that day is
function SheetWeek({ week, average, day, today }: WeekProps) {
  const { days, recorded } = week;
  const most = Math.max(
    1, // food without calories only
    ...days.flatMap(({ total, targets }) => [
      total?.kcal ?? 0,
      targets.kcal ?? 0,
    ]),
  );
  const share = (kcal: number) => `${(kcal / most) * 100}%`;
  const hasTarget = days.some(({ targets }) => targets.kcal !== null);
  return (
    <section className="sheet-week">
      <h2>
        Week, {weekLabel(day)}
        <small>
          {counted(recorded, 'day')} logged
          {hasTarget && ' · the line is the calorie target'}
        </small>
      </h2>
      <table>
        <thead>
          <tr>
            <th scope="col">Day</th>
            <td />
            <Names />
          </tr>
        </thead>
        <tbody>
          {days.map(({ day: date, total, targets }) => (
            <tr key={date} aria-current={date === day ? 'date' : undefined}>
              <th scope="row">
                {weekdayShort(date)} <small>{dayAndMonthShort(date)}</small>
              </th>
              <td>
                <div className="sheet-bar">
                  {total && <i style={{ width: share(total.kcal) }} />}
                  {targets.kcal !== null && (
                    <b style={{ left: share(targets.kcal) }} />
                  )}
                </div>
              </td>
              {total ? (
                <Numbers of={total} />
              ) : (
                <td colSpan={4}>{date > today ? 'Ahead' : 'No entries'}</td>
              )}
            </tr>
          ))}
        </tbody>
        {/* Of one day it would be the same numbers again. */}
        {recorded > 1 && (
          <tbody className="sheet-sum">
            <tr>
              <th scope="row" colSpan={2}>
                Daily average
              </th>
              <Numbers of={average} />
            </tr>
          </tbody>
        )}
      </table>
    </section>
  );
}
