import { useState } from 'react';
import {
  MAX_PRIORITIES,
  prioritiesOf,
  priorityCandidates,
  weekOfTask,
  type Candidate,
  type Planner,
} from '@/entities/planner/index.ts';
import { whenLabel } from '@/features/edit-task/index.ts';
import { Dialog } from '@/shared/ui/index.ts';
import './topThree.css';

const SHOWN = 8; // in a group
const THIS_WEEK = 'This week';

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

interface Props {
  planner: Planner;
  monday: string;
  week?: string; // what the week is called, “this week” if not set
  // `instead` is the task that gives its place
  onPick: (candidate: Candidate, instead?: string) => void;
  onClose: () => void;
}

// What happens to the task when it is chosen
function hintOf(candidate: Candidate, monday: string, week: string): string {
  if (candidate.kind === 'step')
    return `${candidate.of}. Makes a task for ${week}`;
  const { task } = candidate;
  const when = whenLabel(task);
  if (weekOfTask(task) === monday) return `${when}. Only pinned, stays there`;
  const lost = task.time ? 'its day and time' : task.date && 'its day';
  return `${when}. Moves to ${week}${lost ? ` and loses ${lost}` : ''}`;
}

export function PriorityPicker(props: Props) {
  const { planner, monday, week = 'this week', onPick, onClose } = props;
  const [query, setQuery] = useState('');
  // Chosen while all three places are taken: one of them has to go.
  const [fourth, setFourth] = useState<Candidate | null>(null);
  const pinned = prioritiesOf(planner, monday);
  const groups = priorityCandidates(planner, monday, query);

  const pin = (candidate: Candidate, instead?: string) => {
    onPick(candidate, instead);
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
        {groups.map(({ name: group, items }) => {
          const name = group === THIS_WEEK ? capital(week) : group;
          return (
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
                      <span>{hintOf(candidate, monday, week)}</span>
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
          );
        })}
      </div>
    </Dialog>
  );
}
