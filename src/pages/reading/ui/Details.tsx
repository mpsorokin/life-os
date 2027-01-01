import {
  changeDocument,
  type DocumentInfo,
  type DocumentState,
} from '@/entities/reading/index.ts';
import { Icon, IconButton } from '@/shared/ui/index.ts';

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
  labelled,
}: {
  labelled?: boolean;
  doc: DocumentInfo;
  record: DocumentState;
}) {
  if (labelled)
    return (
      <button
        type="button"
        aria-pressed={record.favorite}
        onClick={() => changeDocument(doc.id, { favorite: !record.favorite })}
      >
        <Icon name="star" />
        {record.favorite ? 'Remove favorite' : 'Add to favorites'}
      </button>
    );
  return (
    <IconButton
      icon="star"
      label={'Favorite ' + doc.title}
      className="reading-star"
      aria-pressed={record.favorite}
      onClick={() => changeDocument(doc.id, { favorite: !record.favorite })}
    />
  );
}
