import { useEffect, useId, useState, type KeyboardEvent } from 'react';
import { tidyName, type FoundFood } from '@/entities/planner/index.ts';
import { Icon } from '@/shared/ui/index.ts';

const SHOWN = 20;

interface Props<T> {
  one: 'product' | 'food'; // food: products and meals together
  found: FoundFood<T>;
  textOf: (item: T) => string; // under the name
  isTaken: boolean; // there is a product with exactly this name
  isMealTaken?: boolean; // or a meal
  isArchived: boolean; // and so in the archive
  query: string;
  onQuery: (query: string) => void;
  onPick: (item: T) => void;
  onCreate: (name: string) => void; // a product
  onCreateMeal?: (name: string) => void;
}

// The recent ones, then the others. The focus stays in the field, arrows choose, Enter
// takes the chosen one or, when nothing was found, starts a new one.
export default function PickFood<T extends { id: string; name: string }>(
  props: Props<T>,
) {
  const { one, found, query, onQuery, onPick, onCreate, onCreateMeal } = props;
  const listId = useId();
  const [chosen, setChosen] = useState(-1);

  const many = one === 'food' ? 'Products and meals' : 'Products';
  const what = one === 'food' ? 'food' : 'a product';
  const name = tidyName(query);
  const { recent, others } = found;
  const items = [...recent, ...others.slice(0, SHOWN)];
  const groups = [
    { title: 'Recent', list: recent },
    {
      title: recent.length > 0 ? `Other ${many.toLowerCase()}` : many,
      list: others.slice(0, SHOWN),
    },
  ].filter(({ list }) => list.length > 0);
  const newName = props.isTaken ? '' : name;
  const newMeal = props.isMealTaken ? '' : name;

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
    const item = items[active];
    if (item) onPick(item);
    else if (newName && items.length === 0) onCreate(newName);
  };

  return (
    <div className="food-pick">
      <input
        type="text"
        role="combobox"
        aria-label={`Find ${what}`}
        aria-expanded={items.length > 0}
        aria-controls={listId}
        aria-activedescendant={activeId}
        aria-autocomplete="list"
        autoComplete="off"
        placeholder={`Find ${what}`}
        autoFocus
        data-autofocus=""
        value={query}
        onChange={(event) => {
          onQuery(event.target.value);
          setChosen(-1);
        }}
        onKeyDown={onKeyDown}
      />
      <div id={listId} role="listbox" aria-label={many}>
        {groups.map(({ title, list }) => (
          <div key={title} role="group" aria-label={title}>
            <h3 aria-hidden="true">{title}</h3>
            {list.map((item) => {
              const index = items.indexOf(item);
              return (
                <div
                  key={item.id}
                  id={optionId(index)}
                  role="option"
                  className="found"
                  aria-selected={index === active}
                  onClick={() => onPick(item)}
                >
                  <b>{item.name}</b>
                  <span>{props.textOf(item)}</span>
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
              : `No ${many.toLowerCase().replace(' and ', ' or ')} yet. Enter a name to make the first one.`}
            {props.isArchived &&
              ' There is one in the archive: it can be brought back on the page.'}
          </p>
        )}
      </div>
      <button type="button" className="add" onClick={() => onCreate(newName)}>
        <Icon name="plus" />
        {newName
          ? `Create ${onCreateMeal ? 'the product ' : ''}“${newName}”`
          : 'New product'}
      </button>
      {onCreateMeal && (
        <button
          type="button"
          className="add"
          onClick={() => onCreateMeal(newMeal)}
        >
          <Icon name="plus" />
          {newMeal ? `Create the meal “${newMeal}”` : 'New meal'}
        </button>
      )}
    </div>
  );
}
