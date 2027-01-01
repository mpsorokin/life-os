import {
  countedLabels,
  foodTotal,
  hasTargets,
  leftToTargets,
  targetsLabel,
  type FoodLog,
  type FoodTargets,
} from '@/entities/planner/index.ts';
import { counted, dayAndMonthShort } from '@/shared/lib/index.ts';
import { Icon, shareStyle } from '@/shared/ui/index.ts';
import { picturesOf } from '../model/pictures.ts';

interface Props {
  logs: readonly FoodLog[];
  targets: FoodTargets; // those that hold on this day
  day: string;
  isToday: boolean;
  onAdd: () => void;
  onTargets: () => void;
}

// What the entries of the day come to, next to its targets if there are any. A day
// without entries is not a day without food.
export default function DaySummary({ logs, targets, ...props }: Props) {
  const total = foodTotal(logs);
  const { kcal, protein, fat, carbs } = countedLabels(total);
  const left = leftToTargets(targets, total);
  const pictures = picturesOf(logs);
  const rows = [
    ['Protein', protein, targets.protein],
    ['Fat', fat, targets.fat],
    ['Carbs', carbs, targets.carbs],
  ] as const;
  return (
    <section className="card food-summary" aria-label="Total of the day">
      <div className="card-top">
        <h2>{props.isToday ? 'Today' : dayAndMonthShort(props.day)}</h2>
        <button type="button" className="food-pill" onClick={props.onTargets}>
          <Icon name="target" />
          {hasTargets(targets) ? 'Edit targets' : 'Set targets'}
        </button>
      </div>
      {logs.length > 0 ? (
        <>
          <p className="food-kcal">
            {targets.kcal && (
              <span
                className="food-ring"
                style={shareStyle(Math.min(1, total.kcal / targets.kcal))}
                aria-hidden="true"
              />
            )}
            <b>{kcal}</b> {targets.kcal !== null && `of ${targets.kcal} `}kcal
          </p>
          {pictures.length > 0 && (
            <div className="food-pictures" aria-hidden="true">
              {pictures.map((src) => (
                <img key={src} src={src} alt="" />
              ))}
            </div>
          )}
          <dl>
            {rows.map(([name, value, target]) => (
              <div
                key={name}
                data-of={name}
                style={
                  target
                    ? shareStyle(
                        Math.min(
                          1,
                          total[
                            name === 'Protein'
                              ? 'protein'
                              : name === 'Fat'
                                ? 'fat'
                                : 'carbs'
                          ] / target,
                        ),
                      )
                    : undefined
                }
              >
                <dt>{name}</dt>
                <dd>
                  {value}
                  {target !== null && <small> of {target} g</small>}
                </dd>
              </div>
            ))}
          </dl>
          {props.isToday && hasTargets(left) && (
            <p className="food-left">Left for today: {targetsLabel(left)}</p>
          )}
        </>
      ) : (
        <div className="food-none">
          <p>No entries yet</p>
          <p>
            {hasTargets(targets)
              ? `Targets: ${targetsLabel(targets)}`
              : 'Add a product or meal to see your daily totals.'}
          </p>
        </div>
      )}
      <div className="food-foot">
        <span>{counted(logs.length, 'entry', 'entries')}</span>
        <button type="button" className="btn" onClick={props.onAdd}>
          Add food
          <Icon name="plus" />
        </button>
      </div>
    </section>
  );
}
