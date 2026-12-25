import { useState } from 'react';
import {
  changeWithUndo,
  MAX_PRIORITIES,
  pinStep,
  pinTask,
  prioritiesOf,
  priorityCandidates,
  weekOfTask,
  type Candidate,
  type Planner,
} from '@/entities/planner/index.ts';
import { whenLabel } from '@/features/edit-task/index.ts';
import { uid } from '@/shared/lib/index.ts';
import { Dialog } from '@/shared/ui/index.ts';

const SHOWN = 8; // in a group

interface Props {
  planner: Planner;
  monday: string;
  today: string;
  onClose: () => void;
}

// What happens to the task when it is chosen
function hintOf(candidate: Candidate, monday: string): string {
  if (candidate.kind === 'step')
    return `${candidate.of}. Makes a task for this week`;
  const { task } = candidate;
  const when = whenLabel(task);
  return weekOfTask(task) === monday ? when : `${when}. Moves to this week`;
}

export default function PriorityPicker(props: Props) {
  const { planner, monday, today, onClose } = props;
  const [query, setQuery] = useState('');
  // Chosen while all three places are taken: one of them has to go.
  const [fourth, setFourth] = useState<Candidate | null>(null);
  const pinned = prioritiesOf(planner, monday);
  const groups = priorityCandidates(planner, monday, query);

  const pin = (candidate: Candidate, instead?: string) => {
    const made = { id: uid(), created: today };
    changeWithUndo(
      (p) =>
        candidate.kind === 'task'
          ? pinTask(p, monday, candidate.id, instead)
          : pinStep(p, monday, candidate.link, made, instead),
      `${candidate.title}: in the top three`,
    );
    onClose();
  };

  if (fourth)
    return (
      <Dialog key="replace" title="Three are chosen already" onClose={onClose}>
        <div className="pick">
          <p className="muted">
            Which one gives its place to “{fourth.title}”? Its task stays in the
            plan.
          </p>
          <ul>
            {pinned.map((task) => (
              <li key={task.id}>
                <button
                  type="button"
                  aria-label={`Replace: ${task.title}`}
                  onClick={() => pin(fourth, task.id)}
                >
                  <b>{task.title}</b>
                  <span>
                    {[whenLabel(task), task.done && 'done']
                      .filter(Boolean)
                      .join(', ')}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <button type="button" className="add" onClick={() => setFourth(null)}>
            Back to the list
          </button>
        </div>
      </Dialog>
    );

  return (
    <Dialog key="choose" title="A result for the week" onClose={onClose}>
      <div className="pick form">
        <label>
          Find a task or a step
          <input
            type="text"
            data-autofocus=""
            autoComplete="off"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        {groups.length === 0 && (
          <p className="muted">
            {query.trim()
              ? 'No open task or step has this in the title.'
              : 'There are no open tasks yet. Add one with the quick entry.'}
          </p>
        )}
        {groups.map(({ name, items }) => (
          <section key={name} aria-label={name}>
            <h3>{name}</h3>
            <ul>
              {items.slice(0, SHOWN).map((candidate) => (
                <li key={`${candidate.kind}/${candidate.id}`}>
                  <button
                    type="button"
                    onClick={() =>
                      pinned.length < MAX_PRIORITIES
                        ? pin(candidate)
                        : setFourth(candidate)
                    }
                  >
                    <b>{candidate.title}</b>
                    <span>{hintOf(candidate, monday)}</span>
                  </button>
                </li>
              ))}
            </ul>
            {items.length > SHOWN && (
              <p className="muted">
                {items.length - SHOWN} more. Type a word to narrow it down.
              </p>
            )}
          </section>
        ))}
      </div>
    </Dialog>
  );
}
