import {
  countedLabels,
  foodTotal,
  gramsLabel,
  nutrientLabel,
  nutrientsIn,
  portionLabel,
  scaled,
  type FoodLog,
} from '@/entities/planner/index.ts';
import { counted, timeLabel } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';

interface Props {
  log: FoodLog;
  onEdit: () => void;
  onRepeat?: () => void; // for today, from an earlier day
  onRecipe?: () => void; // the recipe of a meal, if it is still there
}

// One entry of the journal. A meal is one entry too, with its products folded under it.
export default function EntryRow({ log, ...props }: Props) {
  const { kcal, protein, fat, carbs } = countedLabels(foodTotal([log]));
  const amount = portionLabel(log);
  const what = `${log.name}, ${amount}`;
  const edit = log.kind === 'meal' ? 'Edit this entry:' : 'Edit';
  return (
    <li data-past={props.onRepeat ? '' : undefined}>
      <p>
        <b>{log.name}</b>
        <span>
          {log.time && `${timeLabel(log.time)}, `}
          {amount}: protein {protein}, fat {fat}, carbs {carbs}
        </span>
      </p>
      <strong>{kcal} kcal</strong>
      {props.onRepeat && (
        <button
          type="button"
          className="icon-button"
          title="Repeat today"
          aria-label={`Repeat today: ${what}`}
          onClick={props.onRepeat}
        >
          <Icon name="repeat" />
        </button>
      )}
      <button
        type="button"
        className="icon-button"
        title={log.kind === 'meal' ? 'Edit this entry' : 'Edit'}
        aria-label={`${edit} ${what}`}
        onClick={props.onEdit}
      >
        <Icon name="pencil" />
      </button>
      {log.kind === 'meal' && (
        <details>
          <summary>{counted(log.parts.length, 'product')}</summary>
          <ul aria-label={`What was in ${log.name}`}>
            {scaled(log.parts, log.servings).map((part) => (
              <li key={part.ingredientId}>
                {part.name}, {gramsLabel(part.grams)}:{' '}
                {nutrientLabel(
                  'kcal',
                  nutrientsIn(part.per100, part.grams).kcal,
                )}
              </li>
            ))}
          </ul>
          {props.onRecipe && (
            <button type="button" className="add" onClick={props.onRecipe}>
              <Icon name="file-text" />
              Edit recipe
            </button>
          )}
        </details>
      )}
    </li>
  );
}
