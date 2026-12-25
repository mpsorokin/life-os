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
import { newTaskLength, whenLabel } from '@/features/edit-task/index.ts';
import { timeLabel, toDay, uid, useNow } from '@/shared/lib/index.ts';
import { color, Icon } from '@/shared/ui/index.ts';

// Quick task entry from any page. Ctrl+K or ⌘K focuses it.
export default function QuickAdd() {
  const [text, setText] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const today = toDay(useNow());
  const { rule, ...parsed } = parseQuick(text, today);
  const details = [
    whenLabel({ ...parsed, time: null }),
    parsed.time && timeLabel(parsed.time),
    parsed.due && dueLabel(parsed.due),
    rule && ruleLabel(rule),
  ]
    .filter(Boolean)
    .join(', ');

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.code !== 'KeyK') return;
      event.preventDefault();
      input.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (!parsed.title) return;
    const task = { ...parsed, ...newTaskLength(), id: uid(), done: false };
    const id = uid();
    changePlanner(
      (planner) =>
        rule
          ? repeatTask(planner, task, rule, null, id)
          : saveTask(planner, task),
      `Added: ${parsed.title}, ${details}`,
    );
    setText('');
  };

  return (
    <form className="quick" onSubmit={submit}>
      <Icon name="plus" />
      <input
        ref={input}
        aria-label="Quick add a task"
        placeholder="Gym tue 19:00"
        enterKeyHint="done"
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      {parsed.title && (
        <div
          className="quick-hint tinted"
          style={color(DIRECTIONS[parsed.dir].color)}
        >
          <b>{parsed.title}</b>
          <span>Goes to: {details}</span>
          <span>
            <i className="dot" />
            {DIRECTIONS[parsed.dir].name}
          </span>
          <button type="submit" className="btn dark">
            Add
          </button>
        </div>
      )}
    </form>
  );
}
