import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  changeDocument,
  readingStore,
  stateOf,
  type DocumentInfo,
} from '@/entities/reading/index.ts';
import { PATHS } from '@/shared/config/index.ts';
import { useStoredValue } from '@/shared/lib/index.ts';
import { Dialog, Icon } from '@/shared/ui/index.ts';
import { contentUrl } from '../model/load.ts';
import { usePosition } from '../model/usePosition.ts';
import { Details, Favorite } from './Details.tsx';
import { percent } from '../model/labels.ts';
import ReaderSettings from './ReaderSettings.tsx';
import './reader.css';

const fonts = {
  Serif: 'Georgia, serif',
  Onest: "'Onest Variable', sans-serif",
  Mono: 'ui-monospace, monospace',
};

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
  const state = useStoredValue(readingStore);
  const info = stateOf(state, id);
  const prefs = state.preferences;
  const { article, position, goTo } = usePosition(id);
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
          <progress aria-label="Reading progress" max={1} value={position} />
          {percent(position)}
        </div>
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
              onClick={() => setPanel('settings')}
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
      <article
        ref={article}
        className="reader-sheet"
        data-paper={prefs.theme}
        lang={doc.language}
        style={{
          maxWidth: prefs.width + 64,
          fontSize: prefs.size,
          lineHeight: prefs.spacing,
          fontFamily: fonts[prefs.font],
        }}
      >
        <header>
          <Details doc={doc} />
          <h1>{doc.title}</h1>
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
            });
            goTo(complete ? 0 : 1);
          }}
        >
          {complete ? 'Read again' : 'Mark as completed'}
        </button>
        <button
          className="reading-link"
          onClick={() => {
            changeDocument(id, { status: 'Unread', position: 0 });
            void navigate(back, { replace: true });
          }}
        >
          Mark as unread
        </button>
        <Link className="reading-link" to={back}>
          Back to library
        </Link>
      </footer>
      {panel === 'settings' && <ReaderSettings prefs={prefs} close={close} />}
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
            Bookmark this position · {percent(position)}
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
                  {percent(mark.position)} · {mark.label}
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
