import { useState } from 'react';
import { calendarStore } from '@/entities/account/index.ts';
import { lengthLabel } from '@/entities/planner/index.ts';
import { isApple, useStoredValue } from '@/shared/lib/index.ts';

const MAIN = isApple ? '⌘' : 'Ctrl';
const SHIFT = isApple ? '⇧' : 'Shift';

export default function ShortcutsSection() {
  const step = lengthLabel(useStoredValue(calendarStore).step);
  const groups: [string, [keys: string[], what: string][]][] = [
    [
      'Everywhere',
      [
        [[MAIN, 'K'], 'quick entry of a task'],
        [[MAIN, SHIFT, 'F'], 'search'],
        [['Esc'], 'clear the quick entry, close a dialog, cancel dragging'],
      ],
    ],
    [
      'Search',
      [
        [['↑', '↓'], 'choose a result'],
        [['Enter'], 'open it'],
      ],
    ],
    [
      'A task on the day line',
      [
        [['←', '→'], `move by ${step}`],
        [[SHIFT, '←', '→'], `change the length by ${step}`],
      ],
    ],
    [
      'A task in Planner, Hours',
      [
        [['↑', '↓'], `move by ${step}`],
        [['←', '→'], 'move to another day'],
        [[SHIFT, '↑', '↓'], `change the length by ${step}`],
      ],
    ],
    [
      'A card on the board',
      [
        [['←', '→'], 'move to another column'],
        [['↑', '↓'], 'move up or down'],
      ],
    ],
  ];
  const [query, setQuery] = useState('');
  const term = query.trim().toLowerCase();
  const matches = groups
    .map(([where, entries]) => ({
      where,
      keys: entries.filter(([keys, what]) =>
        [where, what, keys.join(' ')].join(' ').toLowerCase().includes(term),
      ),
    }))
    .filter((group) => group.keys.length);
  return (
    <>
      <input
        type="search"
        aria-label="Find a shortcut"
        placeholder="Find a shortcut"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {!matches.length && <p role="status">No shortcuts found.</p>}
      {matches.map(({ where, keys }) => (
        <div key={where} className="shortcuts">
          <h4>{where}</h4>
          <dl>
            {keys.map(([combo, what]) => (
              <div key={what}>
                <dt>
                  {combo.map((key) => (
                    <kbd key={key}>{key}</kbd>
                  ))}
                </dt>
                <dd>{what}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </>
  );
}
