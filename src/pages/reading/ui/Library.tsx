import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import {
  readingStore,
  stateOf,
  statuses,
  type DocumentInfo,
} from '@/entities/reading/index.ts';
import { pathTo } from '@/shared/config/index.ts';
import { useStoredValue } from '@/shared/lib/index.ts';
import { Icon, Segment } from '@/shared/ui/index.ts';
import { Details, Favorite } from './Details.tsx';
import { category, language, percent } from '../model/labels.ts';

const asItIs = (value: string) => value;

export default function Library({ docs }: { docs: DocumentInfo[] }) {
  const state = useStoredValue(readingStore);
  const [params, setParams] = useSearchParams();
  const [expanded, setExpanded] = useState(false);
  const get = (key: string) => params.get(key) ?? '';
  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, {
      replace: true,
      preventScrollReset: true,
      flushSync: true,
    });
  }
  const record = (d: DocumentInfo) => stateOf(state, d.id);
  const recent = (a: DocumentInfo, b: DocumentInfo) =>
    record(b).openedAt - record(a).openedAt;
  const reading = docs
    .filter((d) => record(d).status === 'Reading')
    .sort(recent);
  const completed = docs.filter((d) => record(d).status === 'Completed').length;
  const last = docs.find((d) => d.id === state.lastId);
  const unique = (field: 'language' | 'level' | 'category') =>
    [...new Set(docs.map((d) => d[field]))].sort();
  const q = get('q').trim().toLowerCase();
  const favorites = !!get('favorites');
  const list = get('view') === 'list';
  const filtered = docs
    .filter(
      (d) =>
        (!q ||
          [d.title, d.description, ...d.tags]
            .join(' ')
            .toLowerCase()
            .includes(q)) &&
        (!favorites || record(d).favorite) &&
        (!get('status') || get('status') === record(d).status) &&
        (['category', 'language', 'level'] as const).every(
          (k) => !get(k) || get(k) === d[k],
        ),
    )
    .sort((a, b) => {
      switch (get('sort')) {
        case 'title':
          return a.title.localeCompare(b.title);
        case 'short':
          return a.minutes - b.minutes;
        case 'recent':
          return recent(a, b);
        default:
          return b.createdAt.localeCompare(a.createdAt);
      }
    });
  const active = !!(
    q ||
    favorites ||
    get('status') ||
    get('category') ||
    get('language') ||
    get('level')
  );
  const reset = () => {
    const next = new URLSearchParams(params);
    for (const field of [
      'q',
      'favorites',
      'status',
      'category',
      'language',
      'level',
    ])
      next.delete(field);
    setParams(next, {
      replace: true,
      preventScrollReset: true,
      flushSync: true,
    });
  };
  const target = (doc: DocumentInfo) => ({
    pathname: pathTo.document(doc.id),
    search: params.toString(),
  });
  function filter(
    key: string,
    title: string,
    values: readonly string[],
    label = asItIs,
  ) {
    return (
      <select
        aria-label={title}
        value={get(key)}
        onChange={(e) => update(key, e.target.value)}
      >
        <option value="">All {title.toLowerCase()}</option>
        {values.map((v) => (
          <option value={v} key={v}>
            {label(v)}
          </option>
        ))}
      </select>
    );
  }
  return (
    <div className="library">
      <header className="card library-head">
        <div>
          <h1>Reading Library</h1>
          {last && (active || record(last).status !== 'Reading') && (
            <Link to={target(last)}>
              Last opened · {last.title} <Icon name="arrow-right" />
            </Link>
          )}
        </div>
        <div className="library-counts">
          {(
            [
              ['Total documents', docs.length],
              ['Reading', reading.length],
              ['Completed', completed],
            ] as const
          )
            .filter(([, n], i) => i === 0 || n > 0)
            .map(([label, n]) => (
              <div key={label}>
                <strong>{n}</strong>
                {label}
              </div>
            ))}
        </div>
      </header>
      {!docs.length ? (
        <section className="card">
          <h2>Your library is empty</h2>
          <p className="muted">
            Add a Markdown document to public/library and rebuild the index.
          </p>
        </section>
      ) : (
        <>
          {reading.length > 0 && !active && (
            <section className="library-section" aria-label="Continue reading">
              <h2>Continue reading</h2>
              <div className="library-grid">
                {reading.slice(0, 3).map((doc) => (
                  <Link
                    className="card library-resume"
                    key={doc.id}
                    to={target(doc)}
                  >
                    <b lang={doc.language}>{doc.title}</b>
                    <Details doc={doc} />
                    <span>
                      <progress max={1} value={record(doc).read} />
                      {percent(record(doc).read)}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}
          <section className="library-section" aria-label="Collections">
            <div className="reading-row library-collections">
              <h2>Collections</h2>
              {['', ...unique('category')].map((key) => (
                <button
                  key={key}
                  aria-pressed={key === get('category')}
                  onClick={() =>
                    update('category', key === get('category') ? '' : key)
                  }
                >
                  {key ? category(key) : 'All documents'}{' '}
                  <span>
                    {key
                      ? docs.filter((d) => d.category === key).length
                      : docs.length}
                  </span>
                </button>
              ))}
            </div>
          </section>
          <section
            className="card library-tools form"
            aria-label="Library filters"
            data-expanded={expanded}
          >
            <div className="library-query">
              <Icon name="search" />
              <input
                type="search"
                aria-label="Search your library"
                placeholder="Search your library…"
                value={get('q')}
                onChange={(e) => update('q', e.target.value)}
              />
            </div>
            <button
              className="icon-button library-expand"
              aria-label="Filters"
              aria-expanded={expanded}
              onClick={() => setExpanded(!expanded)}
            >
              <Icon name="sliders" />
            </button>
            {filter('language', 'Languages', unique('language'), language)}
            {filter('level', 'Levels', unique('level'))}
            {filter('status', 'Statuses', statuses)}
            <button
              className="library-favorites"
              aria-pressed={favorites}
              onClick={() => update('favorites', favorites ? '' : '1')}
            >
              <Icon name="star" /> Favorites
            </button>
          </section>
          <section className="library-section" aria-label="Documents">
            <div className="reading-row library-order">
              <h2 aria-live="polite">
                {filtered.length}{' '}
                {filtered.length === 1 ? 'document' : 'documents'}
              </h2>
              {active && (
                <button className="reading-link" onClick={reset}>
                  Clear filters
                </button>
              )}
              <select
                aria-label="Sort documents"
                value={get('sort')}
                onChange={(e) => update('sort', e.target.value)}
              >
                <option value="">Newest first</option>
                <option value="recent">Recently opened</option>
                <option value="title">Title A–Z</option>
                <option value="short">Shortest first</option>
              </select>
              <Segment
                label="Library view"
                options={[
                  ['grid', 'Grid'],
                  ['list', 'List'],
                ]}
                value={list ? 'list' : 'grid'}
                onChange={(v) => update('view', v === 'grid' ? '' : v)}
              />
            </div>
            {!filtered.length ? (
              <div className="card">
                <h2>No matching documents</h2>
                <p className="muted">
                  Try another search or clear the filters.
                </p>
              </div>
            ) : (
              <div className={list ? 'library-list' : 'library-grid'}>
                {filtered.map((doc) => {
                  const info = record(doc);
                  return (
                    <article className="card library-item" key={doc.id}>
                      <Link to={target(doc)}>
                        <span className="library-kind">
                          <Icon
                            name={
                              doc.category === 'engineering'
                                ? 'code-xml'
                                : doc.category === 'newspapers'
                                  ? 'file-text'
                                  : 'book-open'
                            }
                          />
                          {category(doc.category)}
                        </span>
                        <h3 lang={doc.language}>{doc.title}</h3>
                        {!list && <p className="muted">{doc.description}</p>}
                        <Details doc={doc} />
                        <span
                          className="library-status"
                          data-status={info.status}
                        >
                          {info.status}
                          {info.status === 'Reading'
                            ? ' · ' + percent(info.read)
                            : ''}
                        </span>
                      </Link>
                      <Favorite doc={doc} record={info} />
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
