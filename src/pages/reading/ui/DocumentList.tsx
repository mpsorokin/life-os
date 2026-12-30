import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { To } from 'react-router';
import {
  stateOf,
  type DocumentInfo,
  type IndexedDocument,
  type ReadingState,
} from '@/entities/reading/index.ts';
import {
  forgetPlace,
  leavePlace,
  placeLeft,
  seePlace,
} from '../model/place.ts';
import { DocumentItem } from './DocumentItem.tsx';

// A list may have thousands of texts, so it is cut into pieces and only those near the
// screen are in the page. The others are empty boxes as high as the piece was, or as the
// usual one is. The size of a piece fills whole rows of the grid: 2, 3 or 4 in a row.
const PIECE = 48;
const NEAR = '1000px 0px';

// How high one text is, by the look of the list. Kept for the way back from a text.
const usual = { list: 81, grid: 190 };

function Piece({
  className,
  count,
  height,
  startsShown,
  keepShown,
  children,
}: {
  className: string;
  count: number;
  height: number;
  startsShown: boolean;
  keepShown: boolean;
  children: () => ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [{ shown, own }, setLook] = useState<{ shown: boolean; own?: number }>({
    shown: startsShown,
  });
  useEffect(() => {
    const element = box.current;
    if (!element || keepShown) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1);
        if (!entry) return;
        const { isIntersecting, boundingClientRect } = entry;
        // What has the focus stays, or the keyboard would lose its place.
        if (!isIntersecting && element.contains(document.activeElement)) return;
        setLook((was) => {
          if (was.shown === isIntersecting) return was;
          return isIntersecting
            ? { ...was, shown: true }
            : { shown: false, own: boundingClientRect.height / count };
        });
      },
      { rootMargin: NEAR },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [count, keepShown]);
  const visible = keepShown || shown;
  return (
    <div
      ref={box}
      className={className}
      style={visible ? undefined : { height: (own ?? height) * count }}
    >
      {visible && children()}
    </div>
  );
}

export function DocumentList({
  items,
  state,
  grid,
  search,
  target,
}: {
  items: readonly IndexedDocument[];
  state: ReadingState;
  grid: boolean;
  search: string;
  target: (doc: DocumentInfo) => To;
}) {
  const look = grid ? 'grid' : 'list';
  const list = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(usual[look]);
  const [place] = useState(() => placeLeft(search));
  const [start] = useState(() => {
    if (!place) return 0;
    const at = items.findIndex(({ doc }) => doc.id === place.id);
    return at < 0 ? Math.min(place.index, items.length - 1) : at;
  });

  // After ScrollRestoration, which knows nothing of the pieces
  useEffect(() => {
    forgetPlace();
    if (!place) return;
    const link = list.current?.querySelector(
      `[aria-posinset="${start + 1}"] a`,
    );
    if (link) window.scrollBy(0, link.getBoundingClientRect().top - place.top);
  }, [place, start]);

  // The last look at the list, while its rows are still in the page
  useLayoutEffect(() => {
    const box = list.current;
    return () => {
      for (const row of box?.querySelectorAll<HTMLElement>('[data-id]') ?? []) {
        const { top, bottom } = row.getBoundingClientRect();
        if (bottom <= 0) continue;
        const { id = '' } = row.dataset;
        const index = Number(row.getAttribute('aria-posinset')) - 1;
        const link = row.querySelector('a')?.getBoundingClientRect();
        seePlace(search, { id, index, top: link?.top ?? top });
        return;
      }
    };
  }, [search]);

  const first = Math.min(items.length, PIECE);
  useEffect(() => {
    const piece = list.current?.firstElementChild;
    if (!piece) return;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const each = entry.contentRect.height / first;
      usual[look] = each;
      setHeight(each);
    });
    observer.observe(piece);
    return () => observer.disconnect();
  }, [look, first]);

  const open = (doc: DocumentInfo, index: number, top: number) =>
    leavePlace(search, { id: doc.id, index, top });
  const pieces = Array.from(
    { length: Math.ceil(items.length / PIECE) },
    (_, i) => items.slice(i * PIECE, (i + 1) * PIECE),
  );
  const startPiece = Math.floor(start / PIECE);
  // Both pieces are already mounted on entry. Keep them available for tabbing
  // and avoid replacing a short final row with an estimated height.
  const keepShown = pieces.length <= 2;
  return (
    <div className="library-documents" ref={list}>
      {pieces.map((piece, i) => (
        <Piece
          key={i}
          className={grid ? 'library-grid' : 'library-list'}
          count={piece.length}
          height={height}
          startsShown={i === 0 || Math.abs(i - startPiece) <= 1}
          keepShown={keepShown}
        >
          {() =>
            piece.map(({ doc }, j) => (
              <DocumentItem
                key={doc.id}
                doc={doc}
                record={stateOf(state, doc.id)}
                grid={grid}
                index={i * PIECE + j}
                total={items.length}
                to={target(doc)}
                onOpen={open}
              />
            ))
          }
        </Piece>
      ))}
    </div>
  );
}
