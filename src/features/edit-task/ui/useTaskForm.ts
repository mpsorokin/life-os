import { useState } from 'react';
import {
  columnOf,
  columnsOf,
  endRepeat,
  moveCard,
  removeTask,
  repeatOf,
  repeatTask,
  saveTask,
  useEditor,
  type Planner,
  type Task,
} from '@/entities/planner/index.ts';
import {
  isNight,
  isSame,
  mondayOf,
  uid,
  weekdayOf,
} from '@/shared/lib/index.ts';
import { newTaskLength, type TaskDraft, type TaskRequest } from '../model.ts';

export type Kind = 'day' | 'week' | 'inbox' | 'someday';

const kindOf = ({ date, week, someday }: TaskDraft): Kind => {
  if (date) return 'day';
  if (week) return 'week';
  return someday ? 'someday' : 'inbox';
};

// The task being edited together with where it goes and how it repeats
export function useTaskForm(
  { rule: asked, onBoard, onSaved, isMoving, ...draft }: TaskRequest,
  planner: Planner,
  today: string,
  onClose: () => void,
) {
  // Kept apart from the date: the field is empty while a date is being typed.
  const [kind, setKind] = useState(() => kindOf(draft));
  const repeat = repeatOf(planner, draft.id);
  const [rule, setRule] = useState(repeat?.rule ?? asked ?? null);
  const [until, setUntil] = useState(repeat?.until ?? null);
  // An occurrence is changed alone or together with all later ones.
  const [scope, setScope] = useState<'one' | 'later'>('one');
  const single = repeat !== undefined && scope === 'one';
  const [picked, setPicked] = useState<string | null>(null); // a column of the board

  const weekOfTask = (task: TaskDraft) =>
    task.week ?? mondayOf(task.date ?? today);
  // The first day of a repeat: only what has a day or a week repeats.
  const startOf = (task: TaskDraft) => {
    if (kind === 'day') return task.date;
    return kind === 'week' ? weekOfTask(task) : null;
  };

  // The columns to choose from and the one it is in or goes to
  const board = (task: TaskDraft) => {
    if (!draft.id || !(task.project || onBoard)) return null;
    const columns = columnsOf(planner, task.project);
    return {
      columns,
      column: columns.some(({ id }) => id === picked)
        ? picked
        : columnOf(planner, task)?.id,
    };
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
      if (!single && (repeat || chosen))
        return (p) => repeatTask(p, saved, chosen, until, repeatId);
      // Through the board: its last column closes the task and its step.
      const { column } = board(saved) ?? {};
      const lane = saved.project ?? null;
      return (p) =>
        column && column !== columnOf(p, saved)?.id
          ? moveCard(
              saveTask(p, saved),
              id,
              { lane, column, before: null },
              today,
            )
          : saveTask(p, saved);
    },
    onSaved,
    remove: (id) => (p) =>
      repeat && !single ? endRepeat(p, id) : removeTask(p, id),
    removed:
      repeat && !single
        ? `“${draft.title}” no longer repeats`
        : `Task “${draft.title}” deleted`,
    onClose,
  });
  const week = weekOfTask(value);
  const isSeries = !single && Boolean(repeat || (startOf(value) && rule));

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
    canLookForTime: !isMoving && picked === null && isSame(value, draft),
    board: isSeries ? null : board(value),
    // A new card has no choice of a column, only the name of the one it goes to.
    goesTo: !draft.id && onBoard ? columnOf(planner, value)?.name : undefined,
    setColumn: setPicked,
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
