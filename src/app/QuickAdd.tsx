import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type SubmitEvent,
} from 'react';
import { DueFields } from '@/app/quick-add/DueFields.tsx';
import { PlanFields } from '@/app/quick-add/PlanFields.tsx';
import {
  planLabel,
  readEntry,
  type ByHand,
  type Plan,
} from '@/app/quick-add/quickEntry.ts';
import { QuickRow } from '@/app/quick-add/QuickRow.tsx';
import '@/app/quick-add/quickAdd.css';
import {
  changePlanner,
  DIRECTIONS,
  dueLabel,
  dueTime,
  repeatTask,
  saveTask,
  type Deadline,
} from '@/entities/planner/index.ts';
import {
  newTask,
  quickDraft,
  type TaskRequest,
} from '@/features/edit-task/index.ts';
import { isApple, uid, useStoredValue, useToday } from '@/shared/lib/index.ts';
import { color, Icon, IconButton } from '@/shared/ui/index.ts';

// Quick task entry from any page. Ctrl+K or ⌘K focuses it, Esc clears it. The day
// and the deadline that are read from the text can be changed under it.
export default function QuickAdd() {
  const exampleId = useId();
  const draft = useStoredValue(quickDraft);
  const [text, setText] = useState(draft?.text ?? '');
  const [taken, setTaken] = useState(draft);
  const [byHand, setByHand] = useState<ByHand>({});
  const [opened, setOpened] = useState<keyof ByHand | null>(null);
  if (draft !== taken) {
    setTaken(draft);
    if (draft) {
      setText(draft.text);
      setByHand({});
      setOpened(null);
    }
  }
  const input = useRef<HTMLInputElement>(null);
  const today = useToday();
  const preview = useRef<HTMLDivElement>(null);
  const entry = readEntry(text, today, byHand);
  const { task, rule, said, plan, due, news } = entry;
  const setPlan = (value: Plan) =>
    setByHand({ ...byHand, plan: { value, said: said.plan } });
  const setDue = (value: Deadline | null) =>
    setByHand({ ...byHand, due: { value, said: said.due } });
  const forget = (part: keyof ByHand) =>
    setByHand({ ...byHand, [part]: undefined });
  const write = (value: string) => {
    setText(value);
    if (value.trim()) return;
    // The next text is another task.
    setByHand({});
    setOpened(null);
  };
  const toggle = (part: keyof ByHand) =>
    setOpened(opened === part ? null : part);
  // The fields go away together with the focus, so it goes back to their row.
  const closeFields = () => {
    preview.current
      ?.querySelector<HTMLElement>('.quick-row[aria-expanded="true"]')
      ?.focus();
    setOpened(null);
  };

  // A text from elsewhere is checked here before it is added.
  useEffect(() => {
    if (draft) input.current?.focus();
  }, [draft]);

  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.code !== 'KeyK') return;
      event.preventDefault();
      input.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const clear = () => {
    write('');
    quickDraft.set(null);
  };
  const cancel = () => {
    clear();
    if (draft?.onCancel) draft.onCancel();
    else input.current?.focus();
  };
  // Opens the form of a task with all that is chosen here. The text stays until it is
  // saved there.
  const openForm = (more: Partial<TaskRequest> = {}) =>
    newTask(task.date, { ...task, rule, onSaved: clear, ...more });
  const planWorkout = () =>
    openForm({
      date: task.date ?? (task.week ? null : today),
      training: {},
    });
  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (!task.title) return;
    const added = { ...task, id: uid(), done: false, created: today };
    const id = uid();
    changePlanner(
      (planner) =>
        rule
          ? repeatTask(planner, added, rule, null, id)
          : saveTask(planner, added),
      `Added: ${task.title}, ${[entry.when, due && dueLabel(due)].filter(Boolean).join(', ')}`,
    );
    clear();
    // Close the on-screen keyboard and reveal the section switcher again. With a
    // real keyboard the next task can be typed at once.
    if (window.matchMedia('(pointer: coarse)').matches) input.current?.blur();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Escape') {
      if (opened) closeFields();
      else cancel();
    }
    // Enter in a field of a part ends its change. It adds the task only from the text.
    if (
      event.key === 'Enter' &&
      event.target instanceof HTMLInputElement &&
      event.target !== input.current
    ) {
      event.preventDefault();
      closeFields();
    }
  };

  return (
    <form className="quick" onSubmit={submit} onKeyDown={onKeyDown}>
      {task.title && <strong className="quick-title">Quick add</strong>}
      <Icon name="plus" />
      <input
        ref={input}
        aria-label="Quick add a task"
        aria-describedby={text ? undefined : exampleId}
        placeholder="Quick add"
        enterKeyHint="done"
        value={text}
        onChange={(event) => write(event.target.value)}
      />
      {!text && (
        <>
          <kbd aria-hidden="true">{isApple ? '⌘ K' : 'Ctrl K'}</kbd>
          <p id={exampleId} className="quick-hint quick-example">
            For example: dentist tue 19:00
          </p>
        </>
      )}
      {text && <IconButton icon="x" label="Clear the text" onClick={cancel} />}
      {task.title && (
        <div
          ref={preview}
          className="quick-hint quick-preview tinted"
          style={color(DIRECTIONS[task.dir].color)}
        >
          <b>{task.title}</b>
          <span>
            <i className="dot" />
            {DIRECTIONS[task.dir].name}
          </span>
          <QuickRow
            icon={plan.date || plan.week ? 'calendar-days' : 'inbox'}
            name="Plan for"
            value={entry.when}
            isOpen={opened === 'plan'}
            onToggle={() => toggle('plan')}
            news={news.plan && planLabel(news.plan)}
            mine={planLabel(plan)}
            onTake={() => forget('plan')}
            onKeep={() => setPlan(plan)}
          >
            <PlanFields
              plan={plan}
              rule={rule}
              today={today}
              onChange={setPlan}
            />
          </QuickRow>
          {!due && !news.due && opened !== 'due' ? (
            <button className="add" type="button" onClick={() => toggle('due')}>
              + Deadline
            </button>
          ) : (
            <QuickRow
              icon="flag"
              name="Deadline"
              value={due ? dueLabel(due) : 'None'}
              isOpen={opened === 'due'}
              onToggle={() => toggle('due')}
              news={news.due && dueTime(news.due)}
              mine={due ? dueTime(due) : 'no deadline'}
              onTake={() => forget('due')}
              onKeep={() => setDue(due)}
            >
              <DueFields due={due} onChange={setDue} />
            </QuickRow>
          )}
          <button type="button" className="add" onClick={() => openForm()}>
            More details
          </button>
          <div className="quick-actions">
            {entry.isLate && (
              <p className="quick-late" role="status">
                This plan ends after the deadline.
              </p>
            )}
            <button type="submit" className="btn dark">
              {task.dir === 'gym' ? 'Add as a task' : `Add to ${entry.target}`}
            </button>
            {task.dir === 'gym' && (
              <button type="button" className="btn soft" onClick={planWorkout}>
                Plan as workout
              </button>
            )}
          </div>
        </div>
      )}
    </form>
  );
}
