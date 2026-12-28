import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { noRules, type Rules, type Shelf } from '@/entities/reading/index.ts';
import { isSame } from '@/shared/lib/index.ts';
import { Icon, type IconName } from '@/shared/ui/index.ts';
import { isFiltered, placeOf, rulesIn } from '../model/address.ts';
import { coverColor } from '../model/cover.ts';
import type { Option } from '../model/options.ts';

const READING: Rules = { ...noRules, status: ['Reading'] };
const FAVORITES: Rules = { ...noRules, favorites: true };
const COMPLETED: Rules = { ...noRules, status: ['Completed'] };

interface Props {
  params: URLSearchParams;
  shelves: readonly Shelf[];
  count: (rules: Rules) => number;
  onNewShelf: () => void;
}

const isAt = (params: URLSearchParams, rules: Rules) =>
  !params.has('shelf') &&
  !params.has('tab') &&
  !params.get('q') &&
  isSame(rulesIn(params), rules);

export function ShelfLinks({ params, shelves, count, onNewShelf }: Props) {
  return (
    <ul>
      {shelves.map((shelf) => (
        <li key={shelf.id}>
          <Link
            to={{ search: placeOf(params, { shelf }).toString() }}
            aria-current={params.get('shelf') === shelf.id ? 'page' : undefined}
          >
            <Icon name="bookmark" />
            <span>{shelf.name}</span>
            <small>{count(shelf.rules).toLocaleString('en')}</small>
          </Link>
        </li>
      ))}
      <li>
        <button type="button" onClick={onNewShelf}>
          <Icon name="plus" />
          New shelf
        </button>
      </li>
    </ul>
  );
}

// On the left of a wide screen
export function LibraryNav(props: Props & { languages: readonly Option[] }) {
  const { params, count, languages } = props;
  const places: [IconName, string, Rules][] = [
    ['library', 'All books', noRules],
    ['play', 'Reading', READING],
    ['star', 'Favorites', FAVORITES],
    ['circle-check', 'Completed', COMPLETED],
  ];
  return (
    <nav className="library-nav" aria-label="Library">
      <h2>Library</h2>
      <ul>
        {places.map(([icon, name, rules]) => (
          <li key={name}>
            <Link
              to={{ search: placeOf(params, { rules }).toString() }}
              aria-current={isAt(params, rules) ? 'page' : undefined}
            >
              <Icon name={icon} />
              <span>{name}</span>
              <small>{count(rules).toLocaleString('en')}</small>
            </Link>
          </li>
        ))}
      </ul>
      <h2>Languages</h2>
      <ul>
        {languages.map(([code, name]) => {
          const rules = { ...noRules, language: [code] };
          return (
            <li key={code}>
              <Link
                to={{ search: placeOf(params, { rules }).toString() }}
                aria-current={isAt(params, rules) ? 'page' : undefined}
              >
                <i
                  className="library-mark"
                  style={{ '--cover': coverColor(code) } as CSSProperties}
                />
                <span>{name}</span>
                <small>{count(rules).toLocaleString('en')}</small>
              </Link>
            </li>
          );
        })}
      </ul>
      <h2>Saved shelves</h2>
      <ShelfLinks {...props} />
    </nav>
  );
}

// At the top of a narrow one: the bottom belongs to the menu of the app
export function LibraryTabs({ params }: { params: URLSearchParams }) {
  const inShelves = params.has('tab') || params.has('shelf');
  const tabs: [IconName, string, URLSearchParams, boolean][] = [
    [
      'book-open',
      'Library',
      placeOf(params, {}),
      !inShelves &&
        (!isFiltered(params) ||
          !(isAt(params, FAVORITES) || isAt(params, READING))),
    ],
    ['library', 'Shelves', placeOf(params, { tab: 'shelves' }), inShelves],
    [
      'star',
      'Favorites',
      placeOf(params, { rules: FAVORITES }),
      isAt(params, FAVORITES),
    ],
    [
      'play',
      'Reading',
      placeOf(params, { rules: READING }),
      isAt(params, READING),
    ],
  ];
  return (
    <nav className="library-tabs" aria-label="Library">
      {tabs.map(([icon, name, next, isHere]) => (
        <Link
          key={name}
          to={{ search: next.toString() }}
          aria-current={isHere ? 'page' : undefined}
        >
          <Icon name={icon} />
          {name}
        </Link>
      ))}
    </nav>
  );
}
