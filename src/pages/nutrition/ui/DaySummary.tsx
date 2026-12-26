import {
  countedLabels,
  foodTotal,
  hasTargets,
  type FoodLog,
  type FoodTargets,
} from '@/entities/planner/index.ts';
import { counted } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';

interface Props {
  logs: readonly FoodLog[];
  targets: FoodTargets; // those that hold on this day
  onTargets: () => void;
}

// What the entries of the day come to, next to its targets if there are any. A day
// without entries is not a day without food.
export default function DaySummary({ logs, targets, onTargets }: Props) {
  const { kcal, protein, fat, carbs } = countedLabels(foodTotal(logs));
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
          <p className="muted">
            Counted from {counted(logs.length, 'entry', 'entries')}.
          </p>
        </>
      ) : (
        <p className="food-none">No entries</p>
      )}
      <button type="button" className="add" onClick={onTargets}>
        <Icon name="target" />
        {hasTargets(targets) ? 'Change the targets' : 'Set targets'}
      </button>
    </section>
  );
}
