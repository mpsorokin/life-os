import { useState, type ReactNode } from 'react';
import { counted } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import type { FoodKind } from '../model/pictures.ts';
import FoodPicture from './FoodPicture.tsx';

const SHOWN = 6; // until all of them are asked for

interface Props<T> {
  kind: FoodKind;
  title: 'Products' | 'Meals';
  one: string; // “product”
  items: T[];
  archived: T[];
  linesOf: (item: T) => string[]; // under the name
  onAdd?: (item: T) => void; // to the day; then the name opens the editor
  onEdit: (item: T) => void;
  children?: ReactNode; // at the end
}

// Products or meals, to add one to the day, to correct it or to put it away
export default function Catalogue<T extends { id: string; name: string }>(
  props: Props<T>,
) {
  const { kind, title, one, items, archived, onEdit } = props;
  const [isAll, setAll] = useState(false);

  const rows = (list: T[], label: string, onAdd?: (item: T) => void) => (
    <ul className="food-rows" aria-label={label}>
      {list.map((item) => (
        <li key={item.id}>
          <FoodPicture kind={kind} id={item.id} name={item.name} />
          <p>
            <b>
              {onAdd ? (
                <button
                  type="button"
                  title="Edit"
                  aria-label={`Edit the ${one} ${item.name}`}
                  onClick={() => onEdit(item)}
                >
                  {item.name}
                </button>
              ) : (
                item.name
              )}
            </b>
            {props.linesOf(item).map((line) => (
              <span key={line}>{line}</span>
            ))}
          </p>
          <button
            type="button"
            className="icon-button"
            title={onAdd ? 'Add to the day' : 'Edit'}
            aria-label={`${onAdd ? 'Add' : 'Edit'} the ${one} ${item.name}`}
            onClick={() => (onAdd ?? onEdit)(item)}
          >
            <Icon name={onAdd ? 'plus' : 'pencil'} />
          </button>
        </li>
      ))}
    </ul>
  );
  return (
    <>
      {items.length > 0 ? (
        rows(isAll ? items : items.slice(0, SHOWN), title, props.onAdd)
      ) : (
        <p className="food-empty">All of them are in the archive.</p>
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
          <summary>
            <Icon name="chevron-right" />
            Archive, {counted(archived.length, one)}
          </summary>
          {rows(archived, `Archived ${title.toLowerCase()}`)}
        </details>
      )}
    </>
  );
}
