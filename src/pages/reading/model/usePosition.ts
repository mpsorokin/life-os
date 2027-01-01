import { useLayoutEffect, useRef, useState } from 'react';
import {
  changeDocument,
  openDocument,
  readingStore,
  stateOf,
} from '@/entities/reading/index.ts';
import { notesOf, shareRead } from './studyNotes.ts';

// Measure the article only, leaving room for the sticky toolbar and mobile nav.
function geometry(article: HTMLElement) {
  const top = article.getBoundingClientRect().top + window.scrollY;
  const toolbar = article.parentElement?.querySelector('.reader-toolbar');
  const inset = toolbar?.clientHeight ?? 0;
  const bottom = window.innerWidth <= 1000 ? 88 : 0;
  const start = top - inset;
  const length = Math.max(
    0,
    article.offsetHeight - window.innerHeight + inset + bottom,
  );
  const notes = notesOf(article);
  const after = notes
    ? article.getBoundingClientRect().bottom - notes.getBoundingClientRect().top
    : 0;
  return { start, length, scale: length / Math.max(1, length - after) };
}
export function usePosition(id: string) {
  const article = useRef<HTMLElement>(null);
  const [position, setPosition] = useState(
    () => stateOf(readingStore.get(), id).position,
  );
  const [scale, setScale] = useState(1);
  function goTo(fraction: number) {
    const element = article.current;
    if (!element) return;
    setPosition(fraction);
    const { start, length } = geometry(element);
    window.scrollTo(0, fraction === 0 ? 0 : start + fraction * length);
  }

  useLayoutEffect(() => {
    const element = article.current;
    if (!element) return;
    openDocument(id);
    let latest = stateOf(readingStore.get(), id).position;
    let ratio = 1;
    let pending = false;
    let timer: number | undefined;
    function save() {
      window.clearTimeout(timer);
      if (!pending) return;
      pending = false;
      const doc = stateOf(readingStore.get(), id);
      const read = shareRead(latest, ratio);
      if (
        doc.status === 'Reading' &&
        (doc.position !== latest || doc.read !== read)
      )
        changeDocument(id, { position: latest, read });
    }
    function measure() {
      if (!element) return;
      const { start, length, scale: current } = geometry(element);
      if (!length) return;
      ratio = current;
      setScale(ratio);
      const value = Math.min(1, Math.max(0, (window.scrollY - start) / length));
      latest = Math.round(value * 10000) / 10000;
      setPosition(latest);
      pending = true;
      window.clearTimeout(timer);
      timer = window.setTimeout(save, 250);
    }
    function restore() {
      if (!element) return;
      const { start, length, scale: current } = geometry(element);
      if (length > 0) {
        ratio = current;
        setScale(ratio);
      }
      if (latest > 0 && length > 0) window.scrollTo(0, start + latest * length);
    }
    restore();
    const observer = new ResizeObserver(restore);
    observer.observe(element);
    window.addEventListener('scroll', measure);
    window.addEventListener('pagehide', save);
    document.addEventListener('visibilitychange', save);
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', measure);
      window.removeEventListener('pagehide', save);
      document.removeEventListener('visibilitychange', save);
      save();
    };
  }, [id]);
  return {
    article,
    position, // the place in the whole document, to come back to
    shareOf: (place: number) => shareRead(place, scale),
    goTo,
  };
}
