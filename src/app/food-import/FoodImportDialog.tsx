import '@/app/backup/backup.css';
import {
  changeWithUndo,
  compareFood,
  foodImportLabel,
  importFood,
  labelGap,
  per100Label,
  servingsLabel,
  type FoodFile,
  type Planner,
} from '@/entities/planner/index.ts';
import { uid } from '@/shared/lib/index.ts';
import { Dialog } from '@/shared/ui/index.ts';
import './foodImport.css';

const SHOWN = 5; // errors

interface Props {
  planner: Planner;
  file: FoodFile;
  onClose: () => void;
  onDone: () => void;
}

// What the file would add. Until it is confirmed nothing changes.
export default function FoodImportDialog(props: Props) {
  const { planner, file, onClose } = props;
  const { errors } = file;
  const preview = compareFood(planner, file);
  const { products, meals, lost } = preview;
  const label = foodImportLabel(preview);
  const isReady = errors.length === 0 && label !== '';

  const add = () => {
    changeWithUndo((p) => importFood(p, file, uid), `Imported: ${label}`);
    onClose();
    props.onDone();
  };
  return (
    <Dialog title="Import products and meals" onClose={onClose}>
      <div className="restore food-import">
        <p>{file.name}</p>
        {errors.length > 0 ? (
          <div role="alert">
            <p>This file cannot be used. Correct it and choose it again.</p>
            <ul>
              {errors.slice(0, SHOWN).map((error) => (
                <li key={error}>{error}</li>
              ))}
            </ul>
            {errors.length > SHOWN && <p>And {errors.length - SHOWN} more.</p>}
          </div>
        ) : (
          <>
            <table className="number-table">
              <thead>
                <tr>
                  <td />
                  <th scope="col">To add</th>
                  <th scope="col">Already here</th>
                </tr>
              </thead>
              <tbody>
                <tr data-same>
                  <th scope="row">Products</th>
                  <td>{products.length}</td>
                  <td>{preview.knownProducts}</td>
                </tr>
                <tr data-same>
                  <th scope="row">Meals</th>
                  <td>{meals.length}</td>
                  <td>{preview.knownMeals}</td>
                </tr>
              </tbody>
            </table>
            {products.length > 0 && (
              <section aria-label="New products">
                <h3>New products</h3>
                <ul>
                  {products.map(({ name, per100 }) => {
                    const sum = labelGap(per100);
                    return (
                      <li key={name}>
                        <b>{name}</b>
                        <span>{per100Label(per100)}</span>
                        {sum !== null && (
                          <span className="food-import-gap">
                            Check the label: protein, fat and carbs come to
                            about {Math.round(sum)} kcal
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}
            {meals.length > 0 && (
              <section aria-label="New meals">
                <h3>New meals</h3>
                <ul>
                  {meals.map((meal) => (
                    <li key={meal.name}>
                      <b>{meal.name}</b>
                      <span>
                        {servingsLabel(meal.servings)}:{' '}
                        {meal.products
                          .map(({ name, grams }) => `${name} ${grams} g`)
                          .join(', ')}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {lost.length > 0 && (
              <div>
                <p>
                  These meals are left out: a product of theirs is neither in
                  the file nor in the planner.
                </p>
                <ul>
                  {lost.map(({ meal, product }) => (
                    <li key={`${meal}/${product}`}>
                      {meal}: {product}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <p>
              {label
                ? 'What has the same name in the planner stays as it is. A label can be corrected later in Nutrition.'
                : 'There is nothing to add.'}
            </p>
            {label && (
              <p className="muted">
                Undo takes the whole import back, but only until the next
                change. After that products and meals are deleted one by one in
                Nutrition.
              </p>
            )}
          </>
        )}
        <div className="form-actions">
          <button
            type="button"
            className="btn"
            disabled={!isReady}
            onClick={add}
          >
            {isReady ? `Import ${label}` : 'Import'}
          </button>
          <button type="button" className="btn soft" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </Dialog>
  );
}
