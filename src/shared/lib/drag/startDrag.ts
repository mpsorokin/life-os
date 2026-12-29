// Dragging with a mouse, a pen or a finger. A mouse drags after a few pixels.
// A finger holds first, so that a quick swipe still scrolls the page.
import type { PointerEvent } from 'react';

export interface DragPoint {
  x: number;
  y: number;
}

interface Handlers {
  onMove: (point: DragPoint) => void;
  onEnd: (point: DragPoint | null) => void; // null: cancelled
}

const MOVE_PX = 5;
const HOLD_PX = 10;
const HOLD_MS = 250;
const EDGE_PX = 64;
const SPEED_PX = 14;

let dragging = false;

// Safari ignores a touchmove listener added after the finger is down,
// so this one is there from the start.
if (typeof window !== 'undefined')
  window.addEventListener(
    'touchmove',
    (event) => {
      if (dragging && event.cancelable) event.preventDefault();
    },
    { passive: false },
  );

// How far to scroll when the pointer is close to an edge
const pull = (at: number, from: number, to: number) => {
  if (at < from + EDGE_PX)
    return -SPEED_PX * Math.min(1, (from + EDGE_PX - at) / EDGE_PX);
  if (at > to - EDGE_PX)
    return SPEED_PX * Math.min(1, (at - to + EDGE_PX) / EDGE_PX);
  return 0;
};

// `data-drag-still` marks places that stay in sight, such as a line of days at the top: the
// page does not scroll them away from under the pointer.
function scrollNearEdges({ x, y }: DragPoint): boolean {
  if (document.elementFromPoint(x, y)?.closest('[data-drag-still]'))
    return false;
  // A page may have several scrolling boxes: take the one under the pointer.
  const box =
    document.elementFromPoint(x, y)?.closest('[data-drag-scroll]') ??
    document.querySelector('[data-drag-scroll]');
  const rect = box?.getBoundingClientRect();
  const inside =
    rect && x > rect.left && x < rect.right && y > rect.top && y < rect.bottom;
  const before = [window.scrollY, box?.scrollLeft, box?.scrollTop];
  if (box && inside)
    box.scrollBy(
      pull(x, rect.left, rect.right),
      pull(y, rect.top, rect.bottom),
    );
  window.scrollBy(0, pull(y, 0, window.innerHeight));
  return (
    before[0] !== window.scrollY ||
    before[1] !== box?.scrollLeft ||
    before[2] !== box?.scrollTop
  );
}

export function startDrag(event: PointerEvent, handlers: Handlers): void {
  if (event.button !== 0 || !event.isPrimary || dragging) return;
  const { pointerId, clientX, clientY } = event;
  const touch = event.pointerType === 'touch';
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  let point: DragPoint = { x: clientX, y: clientY };
  let active = false;
  let frame = 0;

  const tick = () => {
    if (scrollNearEdges(point)) handlers.onMove(point);
    frame = requestAnimationFrame(tick);
  };
  const begin = () => {
    active = true;
    dragging = true;
    document.documentElement.dataset.dragging = '';
    handlers.onMove(point);
    frame = requestAnimationFrame(tick);
  };
  const hold = touch ? setTimeout(begin, HOLD_MS) : undefined;

  const stop = (end: DragPoint | null) => {
    clearTimeout(hold);
    cancelAnimationFrame(frame);
    listeners.abort();
    if (!active) return;
    dragging = false;
    delete document.documentElement.dataset.dragging;
    // The click that follows a drag must not open the task. The next press
    // is a real one again.
    const after = new AbortController();
    const once = { capture: true, signal: after.signal };
    window.addEventListener(
      'click',
      (click) => {
        click.preventDefault();
        click.stopPropagation();
        after.abort();
      },
      once,
    );
    window.addEventListener('pointerdown', () => after.abort(), once);
    setTimeout(() => after.abort(), 50);
    handlers.onEnd(end);
  };

  window.addEventListener(
    'pointermove',
    (move) => {
      if (move.pointerId !== pointerId) return;
      const far = Math.hypot(move.clientX - clientX, move.clientY - clientY);
      point = { x: move.clientX, y: move.clientY };
      if (active) handlers.onMove(point);
      else if (touch && far > HOLD_PX) stop(null);
      else if (!touch && far > MOVE_PX) begin();
    },
    options,
  );
  window.addEventListener(
    'pointerup',
    (up) => {
      if (up.pointerId === pointerId) stop({ x: up.clientX, y: up.clientY });
    },
    options,
  );
  window.addEventListener(
    'pointercancel',
    (cancel) => {
      if (cancel.pointerId === pointerId) stop(null);
    },
    options,
  );
  window.addEventListener(
    'keydown',
    (key) => {
      if (key.key === 'Escape') stop(null);
    },
    options,
  );
  // A long press opens a menu on Android.
  window.addEventListener(
    'contextmenu',
    (menu) => {
      if (touch) menu.preventDefault();
    },
    options,
  );
}
