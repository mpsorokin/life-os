import { useState } from 'react';
import type { InboxFilter, InboxOrder } from '@/entities/planner/index.ts';
import { Icon } from '@/shared/ui/index.ts';

const ORDERS: [InboxOrder, string][] = [
  ['due', 'Nearest deadline'],
  ['age', 'The oldest first'],
  ['project', 'Project'],
];
const FILTERS: [InboxFilter, string][] = [
  ['noProject', 'No project'],
  ['due', 'With a deadline'],
  ['noLength', 'Not estimated'],
];

interface Props {
  order: InboxOrder;
  filters: InboxFilter[];
  onOrder: (order: InboxOrder) => void;
  onFilters: (filters: InboxFilter[]) => void;
}

export default function InboxTools(props: Props) {
  const [expanded, setExpanded] = useState(false);
  const { order, filters, onOrder, onFilters } = props;
  return (
    <div className="inbox-tools">
      <label>
        <span>Sort by</span>
        <select
          className="field"
          value={order}
          onChange={({ target: { value } }) =>
            onOrder(ORDERS.find(([id]) => id === value)?.[0] ?? 'due')
          }
        >
          {ORDERS.map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <button
        className="btn soft"
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}
      >
        Filters{filters.length > 0 && ' (' + filters.length + ')'}
        <Icon name={expanded ? 'chevron-up' : 'chevron-down'} />
      </button>
      <div className="chips" role="group" aria-label="Show only">
        {FILTERS.map(([id, name]) => {
          const on = filters.includes(id);
          if (!expanded && !on) return null;
          return (
            <button
              type="button"
              key={id}
              aria-pressed={on}
              onClick={() =>
                onFilters(
                  on ? filters.filter((f) => f !== id) : [...filters, id],
                )
              }
            >
              {on && <Icon name={expanded ? 'check' : 'x'} />}
              {name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
