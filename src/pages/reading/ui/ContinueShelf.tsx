import { useEffect, useRef, useState } from 'react';
import { Link, type To } from 'react-router';
import {
  updateAppearance,
  type DocumentInfo,
  type DocumentState,
} from '@/entities/reading/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import { language, percent } from '../model/labels.ts';
import { BookCover } from './BookCover.tsx';

export function ContinueShelf({
  books,
  folded,
  target,
}: {
  books: { doc: DocumentInfo; record: DocumentState }[];
  folded: boolean;
  target: (doc: DocumentInfo) => To;
}) {
  const shelf = useRef<HTMLUListElement>(null);
  const [more, setMore] = useState({ before: false, after: false });
  useEffect(() => {
    const element = shelf.current;
    if (!element) return;
    const look = () => {
      const { scrollLeft, clientWidth, scrollWidth } = element;
      const before = scrollLeft > 1;
      const after = scrollLeft + clientWidth < scrollWidth - 1;
      setMore((was) =>
        was.before === before && was.after === after ? was : { before, after },
      );
    };
    const observer = new ResizeObserver(look);
    observer.observe(element);
    element.addEventListener('scroll', look, { passive: true });
    return () => {
      observer.disconnect();
      element.removeEventListener('scroll', look);
    };
  }, [folded, books.length]);
  const move = (side: 1 | -1) => {
    const element = shelf.current;
    element?.scrollBy({ left: side * element.clientWidth * 0.8 });
  };
  return (
    <section className="library-section" aria-label="Continue reading">
      <div className="reading-row shelf-head">
        <h2>
          <button
            aria-expanded={!folded}
            onClick={() => updateAppearance({ shelfFolded: !folded })}
          >
            Continue reading
            <Icon name={folded ? 'chevron-down' : 'chevron-up'} />
          </button>
        </h2>
        {!folded && (more.before || more.after) && (
          <div className="shelf-arrows">
            <button
              aria-label="Previous books"
              disabled={!more.before}
              onClick={() => move(-1)}
            >
              <Icon name="chevron-left" />
            </button>
            <button
              aria-label="Next books"
              disabled={!more.after}
              onClick={() => move(1)}
            >
              <Icon name="chevron-right" />
            </button>
          </div>
        )}
      </div>
      {!folded && (
        <ul className="shelf" ref={shelf}>
          {books.map(({ doc, record }) => (
            <li key={doc.id}>
              <Link
                to={target(doc)}
                state={{ libraryDepth: 1 }}
                title={doc.title}
                aria-label={`${doc.title}, ${percent(record.read)} read`}
              >
                <BookCover doc={doc} size="full" />
                <span className="shelf-about">
                  <small>
                    {language(doc.language)} · {doc.minutes} min
                  </small>
                  <b lang={doc.language}>{doc.title}</b>
                </span>
                <span className="library-progress">
                  <progress max={1} value={record.read} />
                  {percent(record.read)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
