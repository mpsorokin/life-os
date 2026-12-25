import {
  changeDocument,
  type DocumentInfo,
  type DocumentState,
} from '@/entities/reading/index.ts';
import { Icon } from '@/shared/ui/index.ts';

import { language } from '../model/labels.ts';
export function Details({ doc }: { doc: DocumentInfo }) {
  return (
    <span className="reading-meta">
      {language(doc.language)} · {doc.level} · {doc.minutes} min
    </span>
  );
}
export function Favorite({
  doc,
  record,
}: {
  doc: DocumentInfo;
  record: DocumentState;
}) {
  return (
    <button
      className="icon-button reading-star"
      aria-label={'Favorite ' + doc.title}
      aria-pressed={record.favorite}
      onClick={() => changeDocument(doc.id, { favorite: !record.favorite })}
    >
      <Icon name="star" />
    </button>
  );
}
