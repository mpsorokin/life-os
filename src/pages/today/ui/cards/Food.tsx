import { Link } from 'react-router';
import {
  countedLabels,
  foodOn,
  foodTotal,
  hasTargets,
  leftToTargets,
  targetsLabel,
  targetsOn,
} from '@/entities/planner/index.ts';
import { pathTo } from '@/shared/config/index.ts';
import { counted } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import type { CardProps } from './props.ts';

// The total of the chosen day. Everything else about food is on its own page.
export default function Food({ planner, day, today }: CardProps) {
  const logs = foodOn(planner, day);
  const total = foodTotal(logs);
  const { kcal, protein, fat, carbs } = countedLabels(total);
  const targets = targetsOn(planner, day);
  const target = targets.kcal;
  const left = leftToTargets(targets, total);
  const isAhead = day > today;
  return (
    <section className="card" aria-label="Food">
      <div className="card-top">
        <h2>Food</h2>
        {logs.length > 0 && (
          <span>{counted(logs.length, 'entry', 'entries')}</span>
        )}
      </div>
      {logs.length > 0 ? (
        <>
          <p className="card-number">
            <b>{kcal}</b> {target !== null && `of ${target} `}kcal
          </p>
          <p className="muted">
            Protein {protein}, fat {fat}, carbs {carbs}
          </p>
          {day === today && hasTargets(left) && (
            <p>Left for today: {targetsLabel(left)}</p>
          )}
        </>
      ) : (
        <p className="muted">
          {isAhead ? 'Food is written down up to today.' : 'No entries'}
        </p>
      )}
      <Link className="add" to={pathTo.food(isAhead ? today : day, today)}>
        <Icon name="arrow-right" />
        {isAhead ? 'Open the journal of today' : 'Open the journal'}
      </Link>
    </section>
  );
}
