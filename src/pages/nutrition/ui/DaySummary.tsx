import {
  countedLabels,
  foodTotal,
  hasTargets,
  leftToTargets,
  targetsLabel,
  type FoodLog,
  type FoodTargets,
} from '@/entities/planner/index.ts';
import { counted } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';

interface Props {
  logs: readonly FoodLog[];
  targets: FoodTargets; // those that hold on this day
  isToday: boolean;
  onTargets: () => void;
}

// What the entries of the day come to, next to its targets if there are any. A day
// without entries is not a day without food.
export default function DaySummary({ logs, targets, ...props }: Props) {
  const total = foodTotal(logs);
  const { kcal, protein, fat, carbs } = countedLabels(total);
  const left = leftToTargets(targets, total);
  const rows = [
    ['Protein', protein, targets.protein],
    ['Fat', fat, targets.fat],
    ['Carbs', carbs, targets.carbs],
  ] as const;
  return (
    <section className="card food-summary" aria-label="Total of the day">
      <h2>Total</h2>
      {logs.length > 0 ? (
        <>
          <p className="food-kcal">
            <b>{kcal}</b> {targets.kcal !== null && `of ${targets.kcal} `}kcal
          </p>
          <dl>
            {rows.map(([name, value, target]) => (
              <div key={name}>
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
          <p className="muted">
            Counted from {counted(logs.length, 'entry', 'entries')}.
          </p>
        </>
      ) : (
        hasTargets(targets) && (
          <p className="food-none">Targets: {targetsLabel(targets)}</p>
        )
      )}
      <button type="button" className="add" onClick={props.onTargets}>
        <Icon name="target" />
        {hasTargets(targets) ? 'Change the targets' : 'Set targets'}
      </button>
    </section>
  );
}
