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
import FoodPicture from './FoodPicture.tsx';

interface Props {
  log: FoodLog;
  hasMacros: boolean;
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
      <FoodPicture
        kind={log.kind}
        id={log.kind === 'meal' ? log.mealId : log.ingredientId}
        name={log.name}
      />
      <p>
        <b>{log.name}</b>
        <span>
          {amount}
          {log.time && ` · ${timeLabel(log.time)}`}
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
      {props.hasMacros && (
        <div className="food-macros">
          <span>Protein {protein}</span> <span>Fat {fat}</span>{' '}
          <span>Carbs {carbs}</span>
        </div>
      )}
      {log.kind === 'meal' && (
        <details>
          <summary>
            <Icon name="chevron-right" />
            {counted(log.parts.length, 'product')}
          </summary>
          <div className="food-inside">
            <ul aria-label={`What was in ${log.name}`}>
              {scaled(log.parts, log.servings).map((part) => (
                <li key={part.ingredientId}>
                  <span>
                    {part.name} · {gramsLabel(part.grams)}
                  </span>{' '}
                  <span>
                    {nutrientLabel(
                      'kcal',
                      nutrientsIn(part.per100, part.grams).kcal,
                    )}
                  </span>
                </li>
              ))}
            </ul>
            {props.onRecipe && (
              <button type="button" className="add" onClick={props.onRecipe}>
                <Icon name="file-text" />
                Edit recipe
              </button>
            )}
          </div>
        </details>
      )}
    </li>
  );
}
