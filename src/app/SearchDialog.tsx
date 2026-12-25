import { useEffect, useId, useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router';
import {
  DIRECTIONS,
  EVENT_KINDS,
  eventDay,
  eventLabel,
  findProject,
  searchPlanner,
  usePlanner,
  type Found,
  type Planner,
} from '@/entities/planner/index.ts';
import {
  editEvent,
  editTask,
  newTask,
  whenLabel,
} from '@/features/edit-task/index.ts';
import { PATHS, pathTo } from '@/shared/config/index.ts';
import { fullDate, MONTH_NAMES, useToday } from '@/shared/lib/index.ts';
import { color, Dialog, Icon } from '@/shared/ui/index.ts';

// A page that has no place in the menu
interface Page {
  kind: 'page';
  id: string;
  title: string;
  words: string; // what else it is found by
  done: false;
}
type Item = Found | Page;
const PAGES: Page[] = [
  {
    kind: 'page',
    id: PATHS.insights,
    title: 'Insights',
    words: 'insights reports statistics planned vs actual',
    done: false,
  },
];
// By the beginning of a word, and last in the list: a task matters more.
const pagesFor = (query: string) => {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return PAGES.filter(
    (page) =>
      query.trim().length > 2 &&
      words.every((word) => ` ${page.words}`.includes(` ${word}`)),
  );
};

const GROUPS: { name: string; kinds: Item['kind'][] }[] = [
  { name: 'Tasks', kinds: ['task'] },
  { name: 'Events', kinds: ['event'] },
  { name: 'Projects', kinds: ['project'] },
  { name: 'Goals', kinds: ['goal'] },
  { name: 'Milestones', kinds: ['milestone'] },
  { name: 'Roadmaps', kinds: ['skill'] },
  { name: 'Steps', kinds: ['goal-step', 'skill-step'] },
  { name: 'Notes', kinds: ['note'] },
  { name: 'Exercises', kinds: ['exercise'] },
  { name: 'Pages', kinds: ['page'] },
];
const SHOWN = 20; // in a group

// The date and the place of a result
function contextOf(found: Item, planner: Planner, today: string): string {
  switch (found.kind) {
    case 'page':
      return 'Plan and fact, time, goals and habits over a period';
    case 'task': {
      const { task } = found;
      const year = (task.date ?? task.week ?? today).slice(0, 4);
      return [
        whenLabel(task),
        year !== today.slice(0, 4) && year,
        findProject(planner, task.project)?.name ?? DIRECTIONS[task.dir].name,
      ]
        .filter(Boolean)
        .join(', ');
    }
    case 'event': {
      const { event } = found;
      return `${EVENT_KINDS[event.kind]}, ${fullDate(event.date)}, ${eventLabel(event, event.date)}`;
    }
    case 'project':
      return found.project.client || 'Project';
    case 'goal':
      return `Goal for ${found.goal.year}`;
    case 'goal-step': {
      const { goal, step } = found;
      const month = step.month && MONTH_NAMES[step.month - 1];
      return [goal.title, month, goal.year].filter(Boolean).join(', ');
    }
    case 'milestone':
      return `${found.goal.title}, ${fullDate(found.milestone.date)}`;
    case 'skill':
      return found.tree.name;
    case 'skill-step':
      return `${found.tree.name}, ${found.skill.name}`;
    case 'note':
      return `Note for ${fullDate(found.day)}`;
    case 'exercise':
      return found.workout
        ? `Last on ${fullDate(found.workout.date)}`
        : 'Exercise, not done yet';
  }
}

function colorOf(found: Item): string {
  if (found.kind === 'page') return 'var(--accent)';
  if (found.kind === 'task') return DIRECTIONS[found.task.dir].color;
  if (found.kind === 'event') return DIRECTIONS[found.event.dir].color;
  if (found.kind === 'project') return found.project.color;
  if ('goal' in found) return found.goal.color;
  if (found.kind === 'note') return DIRECTIONS.life.color;
  if (found.kind === 'exercise') return DIRECTIONS.gym.color;
  return DIRECTIONS[found.tree.dir].color;
}

// The page that shows the result among its neighbours
function pathOf(found: Item, today: string): string {
  switch (found.kind) {
    case 'page':
      return found.id;
    case 'task': {
      const { date, week } = found.task;
      if (date) return pathTo.day(date, today);
      return week ? pathTo.week(week, today) : PATHS.inbox;
    }
    case 'event':
      return pathTo.day(eventDay(found.event), today);
    case 'project':
      return pathTo.project(found.project.id);
    case 'goal':
      return pathTo.goal(found.goal.id);
    case 'goal-step':
      return pathTo.goal(found.goal.id, found.step.id);
    case 'milestone':
      return pathTo.goal(found.goal.id, found.milestone.id);
    case 'skill':
    case 'skill-step':
      return pathTo.skill(found.skill.id);
    case 'note':
      return pathTo.note(found.day, today);
    case 'exercise':
      return found.workout
        ? pathTo.workout(found.workout.id)
        : pathTo.exercise(found.id);
  }
}

// The focus stays in the field, arrows choose a result, Enter opens it.
export default function SearchDialog({ onClose }: { onClose: () => void }) {
  const today = useToday();
  const planner = usePlanner(today);
  const navigate = useNavigate();
  const listId = useId();
  const [query, setQuery] = useState('');
  const [withDone, setWithDone] = useState(false);
  const [chosen, setChosen] = useState(0);

  const title = query.trim();
  const found: Item[] = [
    ...searchPlanner(planner, query, today),
    ...pagesFor(query),
  ];
  const done = found.filter((item) => item.done).length;
  const groups = GROUPS.map(({ name, kinds }) => {
    const all = found.filter(
      (item) => kinds.includes(item.kind) && (withDone || !item.done),
    );
    return { name, items: all.slice(0, SHOWN), hidden: all.length - SHOWN };
  }).filter(({ items }) => items.length > 0);
  const items = groups.flatMap((group) => group.items);
  const active = Math.min(chosen, items.length - 1);
  const optionId = (index: number) => `${listId}-${index}`;
  const activeId = active < 0 ? undefined : optionId(active);

  useEffect(() => {
    if (activeId)
      document.getElementById(activeId)?.scrollIntoView({ block: 'nearest' });
  }, [activeId]);

  const open = (item: Item) => {
    onClose();
    void navigate(pathOf(item, today));
    if (item.kind === 'task') editTask(item.task);
    if (item.kind === 'event') editEvent(item.event);
  };
  const create = () => {
    onClose();
    newTask(null, { title });
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step && items.length > 0) {
      event.preventDefault();
      setChosen((active + step + items.length) % items.length);
    }
    // Enter also ends a word in some input methods.
    if (event.key !== 'Enter' || event.nativeEvent.isComposing || !title)
      return;
    event.preventDefault();
    const item = items[active];
    if (item) open(item);
    else if (done > 0) setWithDone(true);
    else create();
  };

  return (
    <Dialog title="Search" onClose={onClose}>
      <div className="search">
        <input
          type="text"
          role="combobox"
          aria-label="What to find"
          aria-expanded={items.length > 0}
          aria-controls={listId}
          aria-activedescendant={activeId}
          aria-autocomplete="list"
          autoComplete="off"
          enterKeyHint="search"
          placeholder="Task, project, goal, step or note"
          data-autofocus=""
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setChosen(0);
          }}
          onKeyDown={onKeyDown}
        />
        <div id={listId} role="listbox" aria-label="Found">
          {groups.map(({ name, items: shown, hidden }) => (
            <div key={name} role="group" aria-label={name}>
              <h3 aria-hidden="true">{name}</h3>
              {shown.map((item) => {
                const index = items.indexOf(item);
                return (
                  <div
                    key={`${item.kind}/${item.id}`}
                    id={optionId(index)}
                    role="option"
                    className="found tinted"
                    aria-selected={index === active}
                    data-done={item.done || undefined}
                    style={color(colorOf(item))}
                    onClick={() => open(item)}
                  >
                    <b>{item.title}</b>
                    <span>
                      <i className="dot" />
                      {contextOf(item, planner, today)}
                      {item.done &&
                        (item.kind === 'project' || item.kind === 'exercise'
                          ? ', archived'
                          : ', done')}
                    </span>
                  </div>
                );
              })}
              {hidden > 0 && (
                <p className="muted" role="presentation">
                  {hidden} more. Add a word to narrow it down.
                </p>
              )}
            </div>
          ))}
        </div>
        <div role="status">
          {title !== '' && items.length === 0 && (
            <p className="muted">
              {done > 0
                ? 'Only completed ones have this in the title.'
                : `Nothing was found for “${title}”.`}
            </p>
          )}
        </div>
        {done > 0 && (
          <button
            type="button"
            className="add"
            aria-pressed={withDone}
            onClick={() => setWithDone(!withDone)}
          >
            <Icon name={withDone ? 'chevron-up' : 'chevron-down'} />
            {withDone ? 'Hide completed' : `Show completed: ${done}`}
          </button>
        )}
        {title !== '' && items.length === 0 && (
          <button type="button" className="add" onClick={create}>
            <Icon name="plus" />
            Create the task “{title}”
          </button>
        )}
      </div>
    </Dialog>
  );
}
