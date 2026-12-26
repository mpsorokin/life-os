import { useState, type ReactNode } from 'react';
import { counted } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';

const SHOWN = 6; // until all of them are asked for

interface Props<T> {
  title: 'Products' | 'Meals';
  one: string; // “product”
  items: T[];
  archived: T[];
  textOf: (item: T) => string; // under the name
  onEdit: (item: T) => void;
  children?: ReactNode; // at the end
}

// The user's own products or meals, to correct one or to put it away
export default function Catalogue<T extends { id: string; name: string }>(
  props: Props<T>,
) {
  const { title, one, items, archived } = props;
  const [isAll, setAll] = useState(false);

  const rows = (list: T[], label: string) => (
    <ul className="food-rows" aria-label={label}>
      {list.map((item) => (
        <li key={item.id}>
          <p>
            <b>{item.name}</b>
            <span>{props.textOf(item)}</span>
          </p>
          <button
            type="button"
            className="icon-button"
            aria-label={`Edit the ${one} ${item.name}`}
            onClick={() => props.onEdit(item)}
          >
            <Icon name="pencil" />
          </button>
        </li>
      ))}
    </ul>
  );
  return (
    <section
      className={`card food-list food-${title.toLowerCase()}`}
      aria-label={title}
    >
      <div className="card-top">
        <h2>{title}</h2>
        {items.length > 0 && <span>{items.length}</span>}
      </div>
      {items.length > 0
        ? rows(isAll ? items : items.slice(0, SHOWN), title)
        : archived.length > 0 && (
            <p className="muted">All of them are in the archive.</p>
          )}
      {items.length > SHOWN && (
        <button
          type="button"
          className="add"
          aria-expanded={isAll}
          onClick={() => setAll(!isAll)}
        >
          <Icon name={isAll ? 'chevron-up' : 'chevron-down'} />
          {isAll ? 'Show fewer' : `Show all: ${items.length}`}
        </button>
      )}
      {props.children}
      {archived.length > 0 && (
        <details>
          <summary>Archive, {counted(archived.length, one)}</summary>
          {rows(archived, `Archived ${title.toLowerCase()}`)}
        </details>
      )}
    </section>
  );
}
