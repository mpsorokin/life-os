import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import {
  noRules,
  placeOf,
  rulesIn,
  type Rules,
  type Shelf,
} from '@/entities/reading/index.ts';
import { isSame } from '@/shared/lib/index.ts';
import { PageNavigation, Icon, type IconName } from '@/shared/ui/index.ts';
import { coverColor } from '../model/cover.ts';
import type { Option } from '../model/options.ts';

const READING: Rules = { ...noRules, status: ['Reading'] };
const FAVORITES: Rules = { ...noRules, favorites: true };
const COMPLETED: Rules = { ...noRules, status: ['Completed'] };

interface Props {
  params: URLSearchParams;
  goalCount: number;
  shelves: readonly Shelf[];
  count: (rules: Rules) => number;
  onNewShelf: () => void;
}

const isAt = (params: URLSearchParams, rules: Rules) =>
  !params.has('shelf') && !params.has('tab') && isSame(rulesIn(params), rules);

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

// Both layouts use the same destinations. A search narrows the current collection.
function destinations(
  { params, shelves, count, goalCount }: Props,
  compact: boolean,
) {
  const rules = rulesIn(params);
  const tab = params.get('tab');
  const onShelf = params.has('shelf');
  const personal = !onShelf && !tab;
  const status = rules.status.length === 1 ? rules.status[0] : undefined;
  const favorite = personal && rules.favorites;
  const reading = personal && !favorite && status === 'Reading';
  const completed = personal && !favorite && status === 'Completed';
  const language =
    !compact &&
    rules.language.length === 1 &&
    isAt(params, { ...noRules, language: rules.language });
  const links: [IconName, string, URLSearchParams, boolean, number][] = [
    [
      'library',
      compact ? 'Library' : 'All books',
      placeOf(params, {}),
      personal && !reading && !favorite && !completed && !language,
      count(noRules),
    ],
    [
      'play',
      'Reading',
      placeOf(params, { rules: READING }),
      reading,
      count(READING),
    ],
    [
      'star',
      'Favorites',
      placeOf(params, { rules: FAVORITES }),
      favorite,
      count(FAVORITES),
    ],
    [
      'circle-check',
      'Completed',
      placeOf(params, { rules: COMPLETED }),
      completed,
      count(COMPLETED),
    ],
  ];
  if (goalCount > 0)
    links.push([
      'target',
      'Goal related',
      placeOf(params, { tab: 'goals' }),
      tab === 'goals',
      goalCount,
    ]);
  links.push([
    'bookmark',
    'Shelves',
    placeOf(params, { tab: 'shelves' }),
    tab === 'shelves' || (compact && onShelf),
    shelves.length,
  ]);
  return links.map(([icon, name, next, current, total]) => {
    const link = (
      <Link
        key={name}
        to={{ search: next.toString() }}
        aria-current={current ? 'page' : undefined}
      >
        <Icon name={icon} />
        <span>{name}</span>
        {!compact && <small>{total.toLocaleString('en')}</small>}
      </Link>
    );
    return compact ? link : <li key={name}>{link}</li>;
  });
}

export function LibraryNav(props: Props & { languages: readonly Option[] }) {
  const { params, count, languages } = props;
  return (
    <>
      <PageNavigation>
        <nav className="library-places" aria-label="Library">
          <ul className="segment">{destinations(props, false)}</ul>
        </nav>
      </PageNavigation>
      <nav className="library-nav" aria-label="Languages and shelves">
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
    </>
  );
}

export function LibraryTabs(props: Props) {
  return (
    <PageNavigation>
      <nav className="library-tabs segment" aria-label="Library">
        {destinations(props, true)}
      </nav>
    </PageNavigation>
  );
}
