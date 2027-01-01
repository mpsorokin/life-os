import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from '@/shared/ui/index.ts';
import { foldTasks } from '../../model/compact.ts';
import PagedTasks from './PagedTasks.tsx';
import TaskList, { type TaskListProps } from './TaskList.tsx';

interface Props extends TaskListProps {
  children: ReactNode; // a button under the list
}

// The first open tasks, the rest one press away. The whole list has its usual pages.
export default function FoldedTasks(props: Props) {
  const { planner, tasks, now, nextId, children } = props;
  const [isOpen, setOpen] = useState(false);
  const shown = foldTasks(tasks, now);
  const isFolded = shown.length < tasks.length;

  // A task that was ticked off leaves the list together with the focus on it: the one
  // that took its place gets it.
  const root = useRef<HTMLDivElement>(null);
  const focused = useRef(-1);
  const ids = shown.map(({ id }) => id).join();
  useLayoutEffect(() => {
    const at = focused.current;
    if (at < 0 || document.activeElement !== document.body) return;
    const boxes = root.current?.querySelectorAll<HTMLElement>('.check');
    const next =
      boxes?.[Math.min(at, boxes.length - 1)] ??
      root.current?.querySelector<HTMLElement>('[aria-expanded]');
    next?.focus({ preventScroll: true });
  }, [ids]);

  const list = { planner, tasks, now, nextId, events: props.events };
  return (
    <div
      ref={root}
      onFocus={({ target }) => {
        const row = target.closest('li');
        focused.current = row
          ? [
              ...(row.parentElement?.querySelectorAll('li:not(.task-event)') ??
                []),
            ].indexOf(row)
          : -1;
      }}
    >
      {isOpen || !isFolded ? (
        <PagedTasks {...list}>{children}</PagedTasks>
      ) : (
        <>
          <TaskList {...list} tasks={shown} />
          <div className="paged-foot">{children}</div>
        </>
      )}
      {isFolded && (
        <button
          type="button"
          className="add"
          aria-expanded={isOpen}
          onClick={() => setOpen(!isOpen)}
        >
          <Icon name={isOpen ? 'chevron-up' : 'chevron-down'} />
          {isOpen ? 'Show fewer' : `Show all ${tasks.length}`}
        </button>
      )}
    </div>
  );
}
