import { useState } from 'react';
import {
  endRepeat,
  removeTask,
  repeatOf,
  repeatTask,
  saveTask,
  useEditor,
  type Planner,
  type Task,
} from '@/entities/planner/index.ts';
import { isNight, mondayOf, uid, weekdayOf } from '@/shared/lib/index.ts';
import { newTaskLength, type TaskDraft } from '../model.ts';

export type Kind = 'day' | 'week' | 'inbox' | 'someday';

const kindOf = ({ date, week, someday }: TaskDraft): Kind => {
  if (date) return 'day';
  if (week) return 'week';
  return someday ? 'someday' : 'inbox';
};

// The task being edited together with where it goes and how it repeats
export function useTaskForm(
  draft: TaskDraft,
  planner: Planner,
  today: string,
  onClose: () => void,
) {
  // Kept apart from the date: the field is empty while a date is being typed.
  const [kind, setKind] = useState(() => kindOf(draft));
  const repeat = repeatOf(planner, draft.id);
  const [rule, setRule] = useState(repeat?.rule ?? null);
  const [until, setUntil] = useState(repeat?.until ?? null);
  // An occurrence is changed alone or together with all later ones.
  const [scope, setScope] = useState<'one' | 'later'>('one');
  const single = repeat !== undefined && scope === 'one';

  const weekOfTask = (task: TaskDraft) =>
    task.week ?? mondayOf(task.date ?? today);
  // The first day of a repeat: only what has a day or a week repeats.
  const startOf = (task: TaskDraft) => {
    if (kind === 'day') return task.date;
    return kind === 'week' ? weekOfTask(task) : null;
  };

  const { value, patch, ready, submit, remove } = useEditor(draft, {
    isReady: (task) => {
      if (task.title.trim() === '') return false;
      const start = startOf(task);
      if (single || !start || !rule) return true;
      return rule.days?.length !== 0 && (!until || until >= start);
    },
    save: (task, id) => {
      const date = kind === 'day' ? task.date : null;
      const saved: Task = {
        ...task,
        title: task.title.trim(),
        id,
        date,
        week: kind === 'week' ? weekOfTask(task) : undefined,
        someday: kind === 'someday' ? true : undefined,
        time: date && task.time,
        night: (date !== null && task.time !== null && task.night) || undefined,
        created: task.id ? task.created : today,
        main: Boolean(date && task.main),
        training: task.dir === 'gym' ? task.training : undefined,
      };
      const chosen = startOf(task) ? rule : null;
      const repeatId = uid();
      return (p) =>
        !single && (repeat || chosen)
          ? repeatTask(p, saved, chosen, until, repeatId)
          : saveTask(p, saved);
    },
    remove: (id) => (p) =>
      repeat && !single ? endRepeat(p, id) : removeTask(p, id),
    removed:
      repeat && !single
        ? `“${draft.title}” no longer repeats`
        : `Task “${draft.title}” deleted`,
    onClose,
  });
  const week = weekOfTask(value);

  const choose = (next: Kind) => {
    setKind(next);
    if (next === 'day' && !value.date)
      patch({ date: week > today ? week : today });
    // A whole week repeats by weeks only.
    if (next === 'week') {
      patch({ week });
      if (rule) setRule({ unit: 'week', every: rule.every });
    }
  };
  // A time before the end of the day in the settings means the night after it.
  const changeTime = (time: string | null) =>
    patch({
      time,
      night: isNight(time) || undefined,
      ...(!value.time && !value.minutes && newTaskLength(time)),
    });
  const changeDate = (date: string | null) => {
    patch({ date });
    // A task repeated on its own weekday moves to the new one.
    if (
      date &&
      value.date &&
      rule?.days?.length === 1 &&
      rule.days[0] === weekdayOf(value.date)
    )
      setRule({ ...rule, days: [weekdayOf(date)] });
  };

  return {
    task: value,
    patch,
    ready,
    submit,
    remove,
    kind,
    choose,
    week,
    changeDate,
    changeTime,
    repeat,
    scope,
    setScope,
    start: single ? null : startOf(value), // null: no repeat to set here
    rule,
    setRule,
    until,
    setUntil,
  };
}

export type TaskForm = ReturnType<typeof useTaskForm>;
