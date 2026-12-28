import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { Root, Element } from 'hast';
import {
  changeDocument,
  readingStore,
  stateOf,
  updateAppearance,
  type DocumentInfo,
} from '@/entities/reading/index.ts';
import { PATHS } from '@/shared/config/index.ts';
import { usePrintName, useStoredValue } from '@/shared/lib/index.ts';
import { Dialog, Icon } from '@/shared/ui/index.ts';
import { contentUrl } from '../model/load.ts';
import { sheetProps, webFont } from '../model/appearance.ts';
import { highlightCode } from '../model/highlight.ts';
import { anchorOf, resumeAt, spokenParts } from '../model/speech.ts';
import { usePosition } from '../model/usePosition.ts';
import { canSpeak, useSpeech } from '../model/useSpeech.ts';
import { CodeBlock } from './CodeBlock.tsx';
import { Details, Favorite } from './Details.tsx';
import { percent } from '../model/labels.ts';
import { Player } from './Player.tsx';
import ReaderSettings, { type Excerpt } from './ReaderSettings.tsx';
import './reader.css';
import './paper.css';
import './code.css';

// Balance columns within a section, so the reader never has to scroll
// back up an entire document to find the start of the next column.
function proseGroups() {
  return (tree: Root) => {
    const blocks: Root['children'] = [];
    let group: Element | undefined;
    for (const node of tree.children) {
      if (node.type === 'text' && !node.value.trim()) continue;
      const byline =
        node.type === 'element' &&
        node.tagName === 'p' &&
        node.children.length === 1 &&
        node.children[0]?.type === 'element' &&
        node.children[0].tagName === 'em';
      if (
        node.type !== 'element' ||
        byline ||
        !['p', 'ol', 'ul', 'blockquote'].includes(node.tagName)
      ) {
        group = undefined;
        blocks.push(node);
        continue;
      }
      if (!group) {
        group = {
          type: 'element',
          tagName: 'div',
          properties: { className: ['reader-prose'] },
          children: [],
        };
        blocks.push(group);
      }
      group.children.push(node);
    }
    tree.children = blocks;
  };
}

function excerpt(article: HTMLElement | null): Excerpt {
  const paragraphs = Array.from(
    article?.querySelectorAll('.reader-prose > p') ?? [],
  )
    .map((p) => p.textContent.trim())
    .filter((text) => text.length > 40);
  return {
    heading: article?.querySelector('h2')?.textContent,
    paragraphs: paragraphs
      .slice(0, 2)
      .map(
        (text) =>
          text.match(/^.{1,140}?[.!?。！？](?=\s|$)/u)?.[0] ??
          (text.length > 140 ? text.slice(0, 137) + '…' : text),
      ),
  };
}

function MarkdownBody({ doc, body }: { doc: DocumentInfo; body: string }) {
  const url = new URL(contentUrl(doc.path), window.location.origin);
  const content = body.replace(
    /^#\s+([^\n]+)\r?\n/,
    (line: string, title: string) => (title.trim() === doc.title ? '' : line),
  );
  return (
    <Markdown
      skipHtml
      remarkPlugins={[remarkGfm]}
      rehypePlugins={[proseGroups, highlightCode]}
      components={{
        img: ({ src, alt, title }) => {
          if (!src || typeof src !== 'string' || !URL.canParse(src, url))
            return null;
          const image = new URL(src, url);
          return ['https:', 'http:'].includes(image.protocol) ? (
            <img
              src={image.href}
              alt={alt ?? ''}
              title={title}
              referrerPolicy="no-referrer"
            />
          ) : null;
        },
        pre: CodeBlock,
        table: ({ children }) => (
          <div className="reader-table">
            <table>{children}</table>
          </div>
        ),
      }}
    >
      {content}
    </Markdown>
  );
}
const headings = (article: HTMLElement | null) =>
  Array.from(article?.querySelectorAll<HTMLElement>('h1,h2,h3,h4,h5,h6') ?? []);

export default function Reader({
  doc,
  body,
}: {
  doc: DocumentInfo;
  body: string;
}) {
  const { id } = doc;
  usePrintName(doc.title);
  const state = useStoredValue(readingStore);
  const info = stateOf(state, id);
  const prefs = state.overrides[id] ?? state.preferences;
  const fontUrl = webFont(prefs.font);
  const [sample, setSample] = useState<Excerpt>({ paragraphs: [] });
  const { article, position, shareOf, goTo } = usePosition(id);
  const read = shareOf(position);
  const speech = useSpeech(doc.language, state.speed);
  const listening = speech.parts !== null;
  const { parts, index, seeking } = speech;
  useEffect(() => {
    if (!parts || seeking) return;
    changeDocument(id, {
      heard:
        index > 0
          ? {
              part: index,
              of: parts.length,
              text: anchorOf(parts[index] ?? ''),
            }
          : undefined,
    });
  }, [id, parts, index, seeking]);
  const [panel, setPanel] = useState<
    'settings' | 'contents' | 'bookmarks' | null
  >(null);
  const [focus, setFocus] = useState(false);
  const [outline, setOutline] = useState<HTMLElement[]>([]);
  const { search } = useLocation();
  const back = { pathname: PATHS.reading, search };
  const navigate = useNavigate();
  const close = () => setPanel(null);
  const complete = info.status === 'Completed';
  useEffect(() => {
    if (!focus || panel) return;
    const exit = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFocus(false);
    };
    window.addEventListener('keydown', exit);
    return () => window.removeEventListener('keydown', exit);
  }, [focus, panel]);
  function addBookmark() {
    const sections = headings(article.current);
    const current = sections
      .filter((h) => h.getBoundingClientRect().top < window.innerHeight * 0.4)
      .at(-1);
    const label = current?.textContent || doc.title;
    changeDocument(id, {
      bookmarks: [...info.bookmarks, { label, position }].sort(
        (a, b) => a.position - b.position,
      ),
    });
  }
  return (
    <div className="reader" data-focus={focus}>
      <div className="reader-toolbar">
        <Link to={back} className="reading-link" aria-label="Back to library">
          <Icon name="chevron-left" />
          <span>Library</span>
        </Link>
        <div className="reader-progress">
          <progress aria-label="Reading progress" max={1} value={read} />
          {percent(read)}
        </div>
        {canSpeak && (
          <button
            className="icon-button reader-listen"
            aria-label="Listen"
            title="Listen"
            aria-pressed={listening}
            onClick={() => {
              if (listening) speech.close();
              else if (article.current) {
                const next = spokenParts(article.current, doc.language);
                speech.open(next, resumeAt(next, info.heard));
              }
            }}
          >
            <Icon name="headphones" />
          </button>
        )}
        {!focus && (
          <>
            <button
              className="icon-button"
              aria-label="Table of contents"
              title="Table of contents"
              onClick={() => {
                setOutline(headings(article.current));
                setPanel('contents');
              }}
            >
              <Icon name="layers" />
            </button>
            <button
              className="icon-button"
              aria-label="Bookmarks"
              title="Bookmarks"
              onClick={() => setPanel('bookmarks')}
            >
              <Icon name="flag" />
            </button>
            <Favorite doc={doc} record={info} />
            <button
              className="icon-button"
              aria-label="Reader settings"
              title="Reader settings"
              onClick={() => {
                setSample(excerpt(article.current));
                setPanel('settings');
              }}
            >
              <Icon name="type" />
            </button>
          </>
        )}
        <button
          className="reader-focus"
          aria-pressed={focus}
          onClick={() => setFocus(!focus)}
        >
          {focus ? 'Exit focus' : 'Focus'}
        </button>
      </div>
      {fontUrl && (
        <link rel="stylesheet" href={fontUrl} referrerPolicy="no-referrer" />
      )}
      <article ref={article} {...sheetProps(prefs)} lang={doc.language}>
        <header>
          <Details doc={doc} />
          <h1>{doc.title}</h1>
          {doc.audio && (
            <audio
              className="reader-recording"
              aria-label="Recording"
              controls
              preload="none"
              src={contentUrl(doc.audio)}
            />
          )}
        </header>
        <MarkdownBody doc={doc} body={body} />
      </article>
      <footer className="reading-row">
        <button
          className="btn"
          onClick={() => {
            changeDocument(id, {
              status: complete ? 'Reading' : 'Completed',
              position: complete ? 0 : 1,
              read: complete ? 0 : 1,
              ...(complete && { heard: undefined }),
            });
            goTo(complete ? 0 : 1);
          }}
        >
          {complete ? 'Read again' : 'Mark as completed'}
        </button>
        <button
          className="reading-link"
          onClick={() => {
            changeDocument(id, {
              status: 'Unread',
              position: 0,
              read: 0,
              heard: undefined,
            });
            void navigate(back, { replace: true });
          }}
        >
          Mark as unread
        </button>
        <Link className="reading-link" to={back}>
          Back to library
        </Link>
      </footer>
      {listening && (
        <Player
          speech={speech}
          speed={state.speed}
          onSpeed={(speed) => updateAppearance({ speed })}
        />
      )}
      {panel === 'settings' && (
        <ReaderSettings
          doc={doc}
          sample={sample}
          prefs={prefs}
          state={state}
          close={close}
        />
      )}
      {panel === 'contents' && (
        <Dialog title="Table of contents" onClose={close}>
          <div className="reader-outline">
            {outline.map((h, i) => (
              <button
                key={i}
                style={{
                  paddingInlineStart: (Number(h.tagName.slice(1)) - 1) * 12,
                }}
                onClick={() => {
                  close();
                  h.tabIndex = -1;
                  h.focus({ preventScroll: true });
                  h.scrollIntoView();
                }}
              >
                {h.textContent}
              </button>
            ))}
          </div>
        </Dialog>
      )}
      {panel === 'bookmarks' && (
        <Dialog title="Bookmarks" onClose={close}>
          <button
            className="btn soft"
            disabled={info.bookmarks.some((b) => b.position === position)}
            onClick={addBookmark}
          >
            Bookmark this position · {percent(read)}
          </button>
          <div className="reader-outline">
            {!info.bookmarks.length && (
              <p className="muted">No bookmarks in this document yet.</p>
            )}
            {info.bookmarks.map((mark, i) => (
              <div key={mark.position}>
                <button
                  onClick={() => {
                    close();
                    goTo(mark.position);
                  }}
                >
                  {percent(shareOf(mark.position))} · {mark.label}
                </button>
                <button
                  className="icon-button"
                  aria-label={'Remove bookmark ' + (i + 1)}
                  onClick={() =>
                    changeDocument(id, {
                      bookmarks: info.bookmarks.filter((b) => b !== mark),
                    })
                  }
                >
                  <Icon name="x" />
                </button>
              </div>
            ))}
          </div>
        </Dialog>
      )}
    </div>
  );
}
