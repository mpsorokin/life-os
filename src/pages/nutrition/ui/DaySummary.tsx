import { foodTotal, type FoodLog } from '@/entities/planner/index.ts';
import { counted } from '@/shared/lib/index.ts';
import { countedLabels } from '../model/amounts.ts';

// What the entries of the day come to. A day without them is not a day without food.
export default function DaySummary({ logs }: { logs: readonly FoodLog[] }) {
  const { kcal, protein, fat, carbs } = countedLabels(foodTotal(logs));
  return (
    <section className="card food-summary" aria-label="Total of the day">
      <h2>Total</h2>
      {logs.length > 0 ? (
        <>
          <p className="food-kcal">
            <b>{kcal}</b> kcal
          </p>
          <dl>
            <div>
              <dt>Protein</dt>
              <dd>{protein}</dd>
            </div>
            <div>
              <dt>Fat</dt>
              <dd>{fat}</dd>
            </div>
            <div>
              <dt>Carbs</dt>
              <dd>{carbs}</dd>
            </div>
          </dl>
          <p className="muted">
            Counted from {counted(logs.length, 'entry', 'entries')}.
          </p>
        </>
      ) : (
        <p className="food-none">No entries</p>
      )}
    </section>
  );
}
