import type { CSSProperties } from 'react';
import type { DocumentInfo } from '@/entities/reading/index.ts';
import {
  chapterOf,
  coverCode,
  coverColor,
  emblemOf,
  hashOf,
  issueOf,
  kindOf,
  monogramOf,
  titleSize,
} from '../model/cover.ts';
import { category } from '../model/labels.ts';
import { EmblemIcon } from './EmblemIcon.tsx';
import './cover.css';

const FRAMES = 3;
const illustrations: Partial<Record<string, string>> = {
  'the-quiet-power-of-discipline': 'left top',
  'airbus-a320-a380-fuel-burn': 'right top',
  'paris-a-travers-les-siecles': 'left bottom',
  'bali-lombok-and-the-wallace-line': 'right bottom',
};

function dateOf({ createdAt, language }: DocumentInfo) {
  return new Date(createdAt).toLocaleDateString(language, {
    dateStyle: 'long',
    timeZone: 'UTC',
  });
}

function Ornament({ doc }: { doc: DocumentInfo }) {
  const kind = kindOf(doc.category);
  if (kind === 'general')
    return <span className="cover-monogram">{monogramOf(doc.title)}</span>;
  if (kind === 'newspapers') {
    const issue = issueOf(doc);
    return (
      <span className="cover-note">
        {issue && <span lang="en">No. {Number(issue)}</span>}
        <span>{dateOf(doc)}</span>
      </span>
    );
  }
  const chapter = kind === 'tutorials' && chapterOf(doc.title);
  if (chapter) return <span className="cover-monogram">{chapter}</span>;
  return <EmblemIcon name={emblemOf(doc.tags).emblem} />;
}

// Drawn from the metadata alone. Whoever shows it says the title in words next to it, so
// for a screen reader there is no cover.
export function BookCover({
  doc,
  size,
}: {
  doc: DocumentInfo;
  size: 'full' | 'small';
}) {
  const position = illustrations[doc.id];
  if (position)
    return (
      <span
        aria-hidden="true"
        className="cover illustrated"
        data-size={size}
        style={{ backgroundPosition: position }}
      />
    );
  const style = {
    '--cover': coverColor(doc.language),
    '--title': titleSize(doc.title),
  } as CSSProperties;
  return (
    <span
      className="cover"
      aria-hidden="true"
      data-size={size}
      data-kind={kindOf(doc.category)}
      data-frame={hashOf(doc.id) % FRAMES}
      style={style}
    >
      <span className="cover-code">{coverCode(doc.language)}</span>
      {size === 'small' ? (
        <EmblemIcon name={emblemOf(doc.tags).emblem} />
      ) : (
        <>
          <span className="cover-kind">{category(doc.category)}</span>
          <span className="cover-title" lang={doc.language}>
            <span>{doc.title}</span>
          </span>
          <Ornament doc={doc} />
        </>
      )}
    </span>
  );
}
