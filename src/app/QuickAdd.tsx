import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import {
  changePlanner,
  DIRECTIONS,
  dueLabel,
  parseQuick,
  repeatTask,
  ruleLabel,
  saveTask,
} from '@/entities/planner/index.ts';
import {
  newTask,
  newTaskLength,
  quickDraft,
  whenLabel,
} from '@/features/edit-task/index.ts';
import {
  addDays,
  dayAndMonth,
  isNight,
  timeLabel,
  uid,
  useStoredValue,
  useToday,
} from '@/shared/lib/index.ts';
import { color, Icon } from '@/shared/ui/index.ts';

// Quick task entry from any page. Ctrl+K or ⌘K focuses it, Esc clears it.
export default function QuickAdd() {
  const draft = useStoredValue(quickDraft);
  const [text, setText] = useState(draft?.text ?? '');
  const [taken, setTaken] = useState(draft);
  if (draft !== taken) {
    setTaken(draft);
    if (draft) setText(draft.text);
  }
  const input = useRef<HTMLInputElement>(null);
  const today = useToday();
  const { rule, ...found } = parseQuick(text, today);
  // While the day goes on after midnight, “01:00” is the night after it.
  const { due } = found;
  const night = found.date !== null && isNight(found.time);
  const parsed = {
    ...found,
    ...(night && { night }),
    ...(due &&
      isNight(due.time) && {
        due: { ...due, date: addDays(due.date, 1) },
      }),
  };
  const details = [
    whenLabel({ ...parsed, time: null, night: undefined }),
    parsed.time &&
      `${night && parsed.date ? `${dayAndMonth(addDays(parsed.date, 1))} · ` : ''}${timeLabel(parsed.time)}`,
    rule && ruleLabel(rule),
  ]
    .filter(Boolean)
    .join(', ');

  // A text from elsewhere is checked here before it is added.
  useEffect(() => {
    if (draft) input.current?.focus();
  }, [draft]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.code !== 'KeyK') return;
      event.preventDefault();
      input.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const clear = () => {
    setText('');
    quickDraft.set(null);
  };
  const cancel = () => {
    clear();
    draft?.onCancel?.();
  };
  // Opens the form of a task. The text stays until it is saved there.
  const planWorkout = () => {
    const { date, week } = parsed;
    newTask(date ?? (week ? null : today), {
      ...parsed,
      date: date ?? (week ? null : today),
      training: {},
      rule,
      onSaved: clear,
    });
  };
  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (!parsed.title) return;
    const task = {
      ...parsed,
      ...newTaskLength(parsed.time),
      id: uid(),
      done: false,
      created: today,
    };
    const id = uid();
    changePlanner(
      (planner) =>
        rule
          ? repeatTask(planner, task, rule, null, id)
          : saveTask(planner, task),
      `Added: ${parsed.title}, ${[details, parsed.due && dueLabel(parsed.due)].filter(Boolean).join(', ')}`,
    );
    clear();
  };

  return (
    <form className="quick" onSubmit={submit}>
      <Icon name="plus" />
      <input
        ref={input}
        aria-label="Quick add a task"
        placeholder="Dentist tue 19:00"
        enterKeyHint="done"
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && !event.nativeEvent.isComposing)
            cancel();
        }}
      />
      {parsed.title && (
        <div
          className="quick-hint tinted"
          style={color(DIRECTIONS[parsed.dir].color)}
        >
          <b>{parsed.title}</b>
          <span>Goes to: {details}</span>
          {parsed.due && (
            <span>
              <Icon name="flag" />
              Deadline {dueLabel(parsed.due)}
            </span>
          )}
          <span>
            <i className="dot" />
            {DIRECTIONS[parsed.dir].name}
          </span>
          <button type="submit" className="btn dark">
            {parsed.dir === 'gym' ? 'Add as a task' : 'Add'}
          </button>
          {parsed.dir === 'gym' && (
            <button type="button" className="btn soft" onClick={planWorkout}>
              Plan as workout
            </button>
          )}
        </div>
      )}
    </form>
  );
}
