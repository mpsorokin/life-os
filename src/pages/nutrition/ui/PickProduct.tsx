import { useEffect, useId, useState, type KeyboardEvent } from 'react';
import {
  findIngredients,
  ingredientNamed,
  ingredientsOf,
  nameKey,
  tidyName,
  type Ingredient,
  type Planner,
} from '@/entities/planner/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import { per100Label } from '../model/amounts.ts';

const SHOWN = 20;

interface Props {
  planner: Planner;
  query: string;
  onQuery: (query: string) => void;
  onPick: (product: Ingredient) => void;
  onCreate: (name: string) => void;
}

// The recent products, then the others. The focus stays in the field, arrows choose,
// Enter takes the chosen one or, when nothing was found, starts a new product.
export default function PickProduct(props: Props) {
  const { planner, query, onQuery, onPick, onCreate } = props;
  const listId = useId();
  const [chosen, setChosen] = useState(-1);

  const name = tidyName(query);
  const { recent, others } = findIngredients(planner, query);
  const items = [...recent, ...others.slice(0, SHOWN)];
  const groups = [
    { title: 'Recent', products: recent },
    {
      title: recent.length > 0 ? 'Other products' : 'Products',
      products: others.slice(0, SHOWN),
    },
  ].filter(({ products }) => products.length > 0);
  const newName = ingredientNamed(planner, name) ? '' : name;
  const isArchived = ingredientsOf(planner, true).some(
    (product) => nameKey(product.name) === nameKey(name),
  );

  // Nothing typed, nothing chosen: Enter in an empty field adds nothing.
  const active = Math.min(
    name ? Math.max(chosen, 0) : chosen,
    items.length - 1,
  );
  const optionId = (index: number) => `${listId}-${index}`;
  const activeId = active < 0 ? undefined : optionId(active);
  useEffect(() => {
    if (activeId)
      document.getElementById(activeId)?.scrollIntoView({ block: 'nearest' });
  }, [activeId]);

  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step && items.length > 0) {
      event.preventDefault();
      setChosen(
        active < 0 && step < 0
          ? items.length - 1
          : (active + step + items.length) % items.length,
      );
    }
    // Enter also ends a word in some input methods.
    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
    event.preventDefault();
    const product = items[active];
    if (product) onPick(product);
    else if (newName && items.length === 0) onCreate(newName);
  };

  return (
    <div className="food-pick">
      <input
        type="text"
        role="combobox"
        aria-label="Find a product"
        aria-expanded={items.length > 0}
        aria-controls={listId}
        aria-activedescendant={activeId}
        aria-autocomplete="list"
        autoComplete="off"
        placeholder="Find a product"
        autoFocus
        data-autofocus=""
        value={query}
        onChange={(event) => {
          onQuery(event.target.value);
          setChosen(-1);
        }}
        onKeyDown={onKeyDown}
      />
      <div id={listId} role="listbox" aria-label="Products">
        {groups.map(({ title, products }) => (
          <div key={title} role="group" aria-label={title}>
            <h3 aria-hidden="true">{title}</h3>
            {products.map((product) => {
              const index = items.indexOf(product);
              return (
                <div
                  key={product.id}
                  id={optionId(index)}
                  role="option"
                  className="found"
                  aria-selected={index === active}
                  onClick={() => onPick(product)}
                >
                  <b>{product.name}</b>
                  <span>{per100Label(product.per100)}</span>
                </div>
              );
            })}
          </div>
        ))}
      </div>
      {others.length > SHOWN && (
        <p className="muted">
          {others.length - SHOWN} more. Add a word to narrow it down.
        </p>
      )}
      <div role="status">
        {items.length === 0 && (
          <p className="muted">
            {name
              ? `Nothing was found for “${name}”.`
              : 'No products yet. Enter a name to make the first one.'}
            {isArchived &&
              ' There is one in the archive: it can be brought back under Products on the page.'}
          </p>
        )}
      </div>
      <button type="button" className="add" onClick={() => onCreate(newName)}>
        <Icon name="plus" />
        {newName ? `Create “${newName}”` : 'New product'}
      </button>
    </div>
  );
}
