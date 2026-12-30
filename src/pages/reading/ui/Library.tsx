import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router';
import { courseStore } from '@/entities/planner/index.ts';
import {
  hasRules,
  indexOf,
  isFiltered,
  lengths,
  noRules,
  placeOf,
  readingStore,
  rulesIn,
  toggled,
  updateAppearance,
  withLength,
  withRules,
  withValue,
  type DocumentInfo,
  type Rules,
  type Shelf,
} from '@/entities/reading/index.ts';
import { pathTo } from '@/shared/config/index.ts';
import { isSame, useNow, useStoredValue } from '@/shared/lib/index.ts';
import { Icon, IconButton } from '@/shared/ui/index.ts';
import { chipsOf, lengthNames } from '../model/chips.ts';
import {
  countOf,
  found,
  goalSorts,
  libraryLists,
  sortIn,
  sorts,
  startedBooks,
} from '../model/found.ts';
import { inWords } from '../model/labels.ts';
import { optionsOf } from '../model/options.ts';
import { CheckMenu } from './CheckMenu.tsx';
import { ContinueShelf } from './ContinueShelf.tsx';
import { DocumentList } from './DocumentList.tsx';
import { FiltersDialog } from './FiltersDialog.tsx';
import { LibraryNav, LibraryTabs, ShelfLinks } from './LibraryNav.tsx';
import { ShelfDialog } from './ShelfDialog.tsx';
import './library.css';

const isMac = /mac|iphone|ipad/i.test(navigator.userAgent);

// Nothing to show, and why
function Nothing({ params, rules }: { params: URLSearchParams; rules: Rules }) {
  const only = (part: Partial<Rules>) =>
    !params.get('q') && isSame(rules, { ...noRules, ...part });
  const [title, text] = only({ favorites: true })
    ? ['No favorites yet', 'The star next to a title puts it here.']
    : only({ status: ['Reading'] })
      ? ['Nothing is started', 'A text you open and do not finish waits here.']
      : only({ status: ['Completed'] })
        ? ['Nothing is completed yet', 'Mark as completed is under each text.']
        : params.has('shelf') && !params.get('q')
          ? [
              'Nothing on this shelf now',
              'A text that fits its rules appears here by itself.',
            ]
          : [
              'No matching documents',
              'Try another search or clear the filters.',
            ];
  return (
    <div className="library-nothing">
      <h3>{title}</h3>
      <p className="muted">{text}</p>
    </div>
  );
}

export default function Library({ docs }: { docs: DocumentInfo[] }) {
  const state = useStoredValue(readingStore);
  const { plan } = useStoredValue(courseStore);
  const [params, setParams] = useSearchParams();
  const [dialog, setDialog] = useState<'filters' | 'new' | 'edit' | null>(null);
  const field = useRef<HTMLInputElement>(null);
  const now = useNow().getTime();

  const index = indexOf(docs);
  const { general, goals, listFor } = libraryLists(index);
  const rules = rulesIn(params);
  const text = params.get('q') ?? '';
  const inGoals = params.get('tab') === 'goals';
  const list = inGoals ? goals : text.trim() ? index : listFor(rules);
  const options = optionsOf(list);
  const languages =
    list === general ? options.language : optionsOf(general).language;
  const sort = sortIn(params, inGoals);
  const grid = params.get('view') === 'grid';
  const search = params.toString();
  const items = found(list, state, { rules, text, sort, now });
  const count = (some: Rules) => countOf(listFor(some), state, some, now);
  const shelf = state.shelves.find(({ id }) => id === params.get('shelf'));
  const isChanged = !!shelf && !isSame(shelf.rules, rules);
  const inShelves = params.get('tab') === 'shelves' && !shelf;
  const active = isFiltered(params);
  const books = startedBooks(general, state);

  // The same place, looked at in another way: no new step in the history.
  const show = (next: URLSearchParams) =>
    setParams(next, {
      replace: true,
      preventScrollReset: true,
      flushSync: true,
    });
  const change = (next: Rules) => show(withRules(params, next));
  const filter = (next: URLSearchParams) =>
    show(inGoals ? next : withValue(next, 'tab', ''));
  const go = (place: { rules?: Rules; shelf?: Shelf }) =>
    setParams(placeOf(params, place));
  const target = (doc: DocumentInfo) => ({
    pathname: pathTo.document(doc.id),
    search,
  });
  const close = () => setDialog(null);

  // Here Ctrl+K is for the library. It is caught before the quick entry of the app.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (
        !(event.ctrlKey || event.metaKey) ||
        event.shiftKey ||
        event.altKey ||
        event.code !== 'KeyK' ||
        !field.current ||
        document.querySelector('dialog[open]')
      )
        return;
      event.preventDefault();
      event.stopPropagation();
      field.current.focus();
      field.current.select();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

  if (!docs.length)
    return (
      <div className="library">
        <div className="library-main">
          <h1>Reading Library</h1>
          <div className="library-nothing">
            <h2>Your library is empty</h2>
            <p className="muted">
              Add a Markdown document to public/library and rebuild the index.
            </p>
          </div>
        </div>
      </div>
    );
  // The user can hide course materials while this tab is open.
  if (inGoals && !goals.length)
    return <Navigate to={{ search: placeOf(params, {}).toString() }} replace />;
  const nav = {
    params,
    goalCount: goals.length,
    shelves: state.shelves,
    count,
    onNewShelf: () => setDialog('new'),
  };
  return (
    <div className="library">
      <LibraryNav {...nav} languages={languages} />
      <div className="library-main">
        <LibraryTabs {...nav} />
        <header className="library-head">
          <div className="library-title" data-shelf={shelf ? true : undefined}>
            {shelf && (
              <Link
                className="reading-link library-back"
                aria-label="Back to shelves"
                title="Back to shelves"
                to={{ search: placeOf(params, { tab: 'shelves' }).toString() }}
              >
                <Icon name="chevron-left" />
              </Link>
            )}
            {inGoals ? (
              <>
                <h1>Goal related</h1>
                {plan ? (
                  <Link
                    className="reading-link library-goal"
                    to={pathTo.goal('python-ai')}
                    title="Python AI Engineer"
                    aria-label="Python AI Engineer"
                  >
                    <Icon name="target" />
                    <span>
                      Python AI<span> Engineer</span>
                    </span>
                  </Link>
                ) : null}
              </>
            ) : (
              <h1 title={shelf?.name}>
                {shelf?.name ??
                  (inShelves ? 'Saved shelves' : 'Reading Library')}
              </h1>
            )}
            {shelf && (
              <span className="library-saved" data-changed={isChanged}>
                <Icon name="bookmark" />
              </span>
            )}
            {shelf && (
              <IconButton
                icon="ellipsis"
                label="Edit shelf"
                title="Edit shelf"
                onClick={() => setDialog('edit')}
              />
            )}
          </div>
          <div className="library-tools">
            <div className="library-query">
              <Icon name="search" />
              <input
                ref={field}
                type="search"
                className="field"
                aria-label={
                  inGoals
                    ? 'Search goal materials'
                    : shelf
                      ? 'Search this shelf'
                      : 'Search your library'
                }
                aria-keyshortcuts="Control+K Meta+K"
                placeholder={
                  inGoals
                    ? 'Search goal texts'
                    : shelf
                      ? 'Search this shelf'
                      : 'Search your library'
                }
                value={text}
                onChange={(event) =>
                  filter(withValue(params, 'q', event.target.value))
                }
              />
              {!text && (
                <kbd aria-hidden="true">{isMac ? '⌘ K' : 'Ctrl K'}</kbd>
              )}
            </div>
            <button
              className="library-button library-filters"
              aria-label="Filters"
              title="Filters"
              data-chosen={hasRules(rules)}
              onClick={() => setDialog('filters')}
            >
              <Icon name="sliders" />
            </button>
          </div>
        </header>
        {inShelves ? (
          <section className="library-shelves" aria-label="Saved shelves">
            <ShelfLinks {...nav} />
          </section>
        ) : (
          <>
            <section className="library-section" aria-label="Documents">
              <div className="reading-row library-order">
                <h2>
                  {active ? 'Results' : inGoals ? 'Materials' : 'Catalog'}
                </h2>
                <span role="status">{inWords(items.length)}</span>
                <div className="library-menus">
                  <CheckMenu
                    label="Type"
                    options={options.category}
                    chosen={rules.category}
                    onToggle={(value) =>
                      change(toggled(rules, 'category', value))
                    }
                  />
                  <CheckMenu
                    label="Level"
                    options={options.level}
                    chosen={rules.level}
                    onToggle={(value) => change(toggled(rules, 'level', value))}
                  />
                  <CheckMenu
                    label="Time"
                    options={lengths.map((length) => [
                      length,
                      lengthNames[length],
                    ])}
                    chosen={rules.length ? [rules.length] : []}
                    onToggle={(value) => change(withLength(rules, value))}
                  />
                </div>
                <select
                  className="library-button"
                  aria-label="Sort documents"
                  value={sort}
                  onChange={({ target: { value } }) =>
                    show(
                      withValue(
                        params,
                        'sort',
                        value === (inGoals ? 'course' : 'newest') ? '' : value,
                      ),
                    )
                  }
                >
                  {Object.entries(inGoals ? goalSorts : sorts).map(
                    ([key, name]) => (
                      <option key={key} value={key}>
                        {name}
                      </option>
                    ),
                  )}
                </select>
                <div
                  className="library-view"
                  role="group"
                  aria-label="Library view"
                >
                  {(
                    [
                      ['list', 'List', 'list'],
                      ['grid', 'Grid', 'layout-grid'],
                    ] as const
                  ).map(([view, name, icon]) => (
                    <button
                      key={view}
                      aria-label={name}
                      title={name}
                      aria-pressed={grid === (view === 'grid')}
                      onClick={() =>
                        show(
                          withValue(
                            params,
                            'view',
                            view === 'grid' ? view : '',
                          ),
                        )
                      }
                    >
                      <Icon name={icon} />
                    </button>
                  ))}
                </div>
              </div>
              {active && (
                <div className="reading-row library-chips">
                  {chipsOf(rules).map(({ label, without }) => (
                    <button
                      key={label}
                      aria-label={`Remove ${label}`}
                      onClick={() => change(without)}
                    >
                      <span>
                        {label}
                        <Icon name="x" />
                      </span>
                    </button>
                  ))}
                  {isChanged && (
                    <>
                      <button
                        className="reading-link"
                        onClick={() =>
                          updateAppearance({
                            shelves: state.shelves.map((other) =>
                              other === shelf ? { ...shelf, rules } : other,
                            ),
                          })
                        }
                        disabled={!hasRules(rules)}
                      >
                        Save to the shelf
                      </button>
                      <button
                        className="reading-link"
                        onClick={() => change(shelf.rules)}
                      >
                        Back to its rules
                      </button>
                    </>
                  )}
                  {!inGoals && !shelf && hasRules(rules) && (
                    <button
                      className="reading-link"
                      onClick={() => setDialog('new')}
                    >
                      <Icon name="bookmark" />
                      Save as shelf
                    </button>
                  )}
                  <button
                    className="reading-link"
                    onClick={() =>
                      setParams(
                        placeOf(params, inGoals ? { tab: 'goals' } : {}),
                      )
                    }
                  >
                    Clear filters
                  </button>
                </div>
              )}
              {!inGoals && !active && books.length > 0 && (
                <ContinueShelf
                  books={books}
                  folded={state.shelfFolded}
                  target={target}
                />
              )}
              {!items.length ? (
                <Nothing params={params} rules={rules} />
              ) : (
                <div
                  className="library-table"
                  data-one-language={rules.language.length === 1}
                  data-one-level={rules.level.length > 0}
                >
                  {!grid && (
                    <div className="library-columns" aria-hidden="true">
                      <span>Title</span>
                      <span>Language</span>
                      <span>Level</span>
                      <span>Time</span>
                      <span>Status</span>
                    </div>
                  )}
                  <DocumentList
                    key={grid ? 'grid' : 'list'}
                    items={items}
                    state={state}
                    grid={grid}
                    search={search}
                    target={target}
                  />
                </div>
              )}
            </section>
          </>
        )}
      </div>
      {dialog === 'filters' && (
        <FiltersDialog
          rules={rules}
          options={options}
          count={items.length}
          onChange={(next) => filter(withRules(params, next))}
          onClose={close}
        />
      )}
      {(dialog === 'new' || (dialog === 'edit' && shelf)) && (
        <ShelfDialog
          shelf={dialog === 'edit' ? shelf : undefined}
          start={dialog === 'edit' && shelf ? shelf.rules : rules}
          options={options}
          count={count}
          onSaved={(saved) => {
            close();
            go({ shelf: saved });
          }}
          onDeleted={() => {
            close();
            go({});
          }}
          onClose={close}
        />
      )}
    </div>
  );
}
