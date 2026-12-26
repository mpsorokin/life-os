import { Icon, NumberInput } from '@/shared/ui/index.ts';
import { formatPortion, parsePortion } from '../model/amounts.ts';

export interface PartRow {
  id: string;
  name: string;
  grams: number | null;
  note?: string;
}

interface Props {
  legend: string; // what the mass is of
  rows: PartRow[];
  added: string | null; // the focus starts in this one
  isAddFirst: boolean; // or on the button
  onGrams: (id: string, grams: number | null) => void;
  onRemove: (id: string) => void;
  onAdd: () => void;
}

// The products of a meal with their masses
export default function PartsFields(props: Props) {
  const { legend, rows, added, isAddFirst } = props;
  return (
    <fieldset className="food-parts">
      <legend>{legend}</legend>
      {rows.length > 0 && (
        <ul>
          {rows.map(({ id, name, grams, note }) => (
            <li key={id}>
              <p>
                <b>{name}</b>
                {note && <span>{note}</span>}
              </p>
              <div>
                <NumberInput
                  isFirst={id === added}
                  className="field"
                  label={`${name}, g`}
                  placeholder="g"
                  inputMode="decimal"
                  hint="More than zero."
                  value={grams}
                  parse={parsePortion}
                  format={formatPortion}
                  onChange={(value) => props.onGrams(id, value)}
                />
              </div>
              <button
                type="button"
                className="icon-button"
                aria-label={`Take out ${name}`}
                onClick={(event) => {
                  // The button goes away with its row.
                  event.currentTarget
                    .closest('fieldset')
                    ?.querySelector<HTMLElement>('.add')
                    ?.focus();
                  props.onRemove(id);
                }}
              >
                <Icon name="x" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        className="add"
        autoFocus={isAddFirst}
        data-autofocus={isAddFirst ? '' : undefined}
        onClick={props.onAdd}
      >
        <Icon name="plus" />
        Add a product
      </button>
    </fieldset>
  );
}
