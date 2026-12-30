import { Link, type To } from 'react-router';
import type { DocumentInfo, DocumentState } from '@/entities/reading/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import { emblemOf } from '../model/cover.ts';
import { category, language, percent, topicName } from '../model/labels.ts';
import { BookCover } from './BookCover.tsx';
import { Favorite } from './Details.tsx';

// A row of the list or a card of the grid
export function DocumentItem({
  doc,
  record,
  grid,
  index,
  total,
  to,
  onOpen,
}: {
  doc: DocumentInfo;
  record: DocumentState;
  grid: boolean;
  index: number;
  total: number;
  to: To;
  onOpen: (doc: DocumentInfo, index: number, top: number) => void;
}) {
  const { topic } = emblemOf(doc.tags);
  return (
    <article
      className="library-item"
      data-id={doc.id}
      aria-posinset={index + 1}
      aria-setsize={total}
    >
      <Link
        to={to}
        state={{ libraryDepth: 1 }}
        onClick={(event) => {
          if (
            event.button === 0 &&
            !event.metaKey &&
            !event.ctrlKey &&
            !event.shiftKey &&
            !event.altKey
          )
            onOpen(doc, index, event.currentTarget.getBoundingClientRect().top);
        }}
      >
        <BookCover doc={doc} size={grid ? 'full' : 'small'} />
        <span className="item-name">
          <h3 lang={doc.language}>{doc.title}</h3>
          <span className="item-kind">{category(doc.category)}</span>
          {grid && <span className="item-about">{doc.description}</span>}
        </span>
        <span className="item-facts">
          <span className="item-topic">
            {topic ? topicName(topic) : category(doc.category)}
          </span>
          <span className="item-language">{language(doc.language)}</span>
          <span className="item-level">{doc.level}</span>
          <span className="item-time">
            {doc.minutes} min
            {doc.audio && (
              <i role="img" aria-label="With a recording">
                <Icon name="headphones" />
              </i>
            )}
          </span>
        </span>
        <span className="item-status">
          <span className="library-status" data-status={record.status}>
            {record.status}
          </span>
          {record.status === 'Reading' && (
            <span className="library-progress">
              <progress aria-label="Read" max={1} value={record.read} />
              {percent(record.read)}
            </span>
          )}
        </span>
      </Link>
      <Favorite doc={doc} record={record} />
    </article>
  );
}
