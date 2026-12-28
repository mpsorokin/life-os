import { useState, type ReactNode } from 'react';
import type { Planner, Task } from '@/entities/planner/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import TaskList from './TaskList.tsx';

const PAGE = 5;

interface Props {
  planner: Planner;
  tasks: Task[];
  now: Date;
  children?: ReactNode; // a button under the list, in one row with the pages
}

// A list of tasks by pages, in the order it was given. A short list has no pages.
export default function PagedTasks({ planner, tasks, now, children }: Props) {
  const [chosen, setChosen] = useState(0);
  const last = Math.max(0, Math.ceil(tasks.length / PAGE) - 1);
  // The list may have become shorter since the page was chosen.
  const page = Math.min(chosen, last);
  return (
    <>
      <TaskList
        planner={planner}
        tasks={tasks.slice(page * PAGE, (page + 1) * PAGE)}
        now={now}
      />
      {(children || last > 0) && (
        <div className="paged-foot">
          {children}
          {last > 0 && (
            <div className="pages" role="group" aria-label="Pages of the list">
              <button
                type="button"
                className="icon-button"
                aria-label="Previous page"
                disabled={page === 0}
                onClick={() => setChosen(page - 1)}
              >
                <Icon name="chevron-left" />
              </button>
              <span
                role="status"
                aria-label={`Page ${page + 1} of ${last + 1}`}
              >
                {page + 1} / {last + 1}
              </span>
              <button
                type="button"
                className="icon-button"
                aria-label="Next page"
                disabled={page === last}
                onClick={() => setChosen(page + 1)}
              >
                <Icon name="chevron-right" />
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
