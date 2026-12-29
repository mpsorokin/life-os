import { tidyName, type FoundFood } from '@/entities/planner/index.ts';
import { useCombobox } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';

const SHOWN = 20;

export interface FoodNote {
  kind?: string; // next to the name, in a list of several kinds
  lines: string[]; // under it
}

interface Props<T> {
  one: 'product' | 'food'; // food: products and meals together
  found: FoundFood<T>;
  noteOf: (item: T) => FoodNote;
  isTaken: boolean; // there is a product with exactly this name
  isMealTaken?: boolean; // or a meal
  isArchived: boolean; // and so in the archive
  picked?: string | null; // id of the one the user has come back from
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

  const { listId, choose, fieldProps, optionProps } = useCombobox({
    count: items.length,
    // Nothing typed, nothing chosen: Enter in an empty field adds nothing.
    isFirstChosen: name !== '',
    start: items.findIndex(({ id }) => id === props.picked),
    onEnter: (active) => {
      const item = items[active];
      if (item) onPick(item);
      else if (newName && items.length === 0) onCreate(newName);
    },
  });

  return (
    <div className="food-pick">
      <input
        {...fieldProps}
        aria-label={`Find ${what}`}
        placeholder={`Find ${what}`}
        autoFocus
        data-autofocus=""
        value={query}
        onChange={(event) => {
          onQuery(event.target.value);
          choose(-1);
        }}
      />
      <div id={listId} role="listbox" aria-label={many}>
        {groups.map(({ title, list }) => (
          <div key={title} role="group" aria-label={title}>
            <h3 aria-hidden="true">{title}</h3>
            {list.map((item) => {
              const { kind, lines } = props.noteOf(item);
              return (
                <div
                  {...optionProps(items.indexOf(item))}
                  key={item.id}
                  className="found"
                  onClick={() => onPick(item)}
                >
                  {/* The spaces are for a screen reader: it reads the row as one text. */}
                  <span className="food-found">
                    <b className="row-title">{item.name}</b>{' '}
                    {kind && <small className="food-kind">{kind}</small>}
                  </span>
                  {lines.map((line) => (
                    <span key={line} className="row-note">
                      {' '}
                      {line}
                    </span>
                  ))}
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
