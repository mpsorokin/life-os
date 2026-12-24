import { useState, type SubmitEvent } from 'react';
import {
  changePlanner,
  changeWithUndo,
  goalShare,
  saveGoal,
  setGoalStep,
  type Goal,
  type GoalStep,
  type Planner,
} from '@/entities/planner/index.ts';
import { newTask } from '@/features/edit-task/index.ts';
import { monthName, shortDate, toDay, uid } from '@/shared/lib/index.ts';
import { CheckButton, color, Icon } from '@/shared/ui/index.ts';

interface Props {
  goal: Goal;
  planner: Planner;
  today: string;
  onEdit: () => void;
}

const MONTHS = Array.from({ length: 12 }, (_, i) =>
  monthName(toDay(new Date(2027, i, 1))),
);

export default function GoalCard({ goal, planner, today, onEdit }: Props) {
  const [text, setText] = useState('');
  const share = goalShare(goal);

  // Always change the saved goal: the one in props may be a moment old.
  const changeSteps =
    (change: (steps: GoalStep[]) => GoalStep[]) => (p: Planner) => {
      const saved = p.goals.find((g) => g.id === goal.id);
      return saved ? saveGoal(p, { ...saved, steps: change(saved.steps) }) : p;
    };

  const addStep = (event: SubmitEvent) => {
    event.preventDefault();
    const step = { id: uid(), text: text.trim(), month: null, done: false };
    if (!step.text) return;
    changePlanner(changeSteps((steps) => [...steps, step]));
    setText('');
  };

  return (
    <section
      className="card goal tinted"
      aria-label={goal.title}
      style={color(goal.color, share)}
    >
      <div className="card-top">
        <h2>{goal.title}</h2>
        <button
          type="button"
          className="icon-button"
          aria-label={`Изменить: ${goal.title}`}
          onClick={onEdit}
        >
          <Icon name="pencil" />
        </button>
      </div>
      {goal.why && <p className="hand">{goal.why}</p>}
      <div className="goal-share">
        <i />
        <span>{Math.round(share * 100)}%</span>
      </div>
      <ul>
        {goal.steps.map((step) => {
          const planned = planner.tasks.find(
            (task) => task.goal?.step === step.id && !task.done,
          );
          return (
            <li key={step.id} data-done={step.done || undefined}>
              <CheckButton
                checked={step.done}
                label={step.text}
                onToggle={() =>
                  changePlanner((p) =>
                    setGoalStep(p, goal.id, step.id, !step.done),
                  )
                }
              />
              <div className="goal-step">
                <span>{step.text}</span>
                {planned && (
                  <small>
                    В плане:{' '}
                    {planned.date ? shortDate(planned.date) : 'без даты'}
                  </small>
                )}
              </div>
              <select
                aria-label={`Месяц: ${step.text}`}
                value={step.month ?? ''}
                onChange={(event) => {
                  const month = Number(event.target.value) || null;
                  changePlanner(
                    changeSteps((steps) =>
                      steps.map((s) =>
                        s.id === step.id ? { ...s, month } : s,
                      ),
                    ),
                  );
                }}
              >
                <option value="">месяц</option>
                {MONTHS.map((name, i) => (
                  <option key={name} value={i + 1}>
                    {name}
                  </option>
                ))}
              </select>
              {!step.done && !planned && (
                <button
                  type="button"
                  className="icon-button"
                  title="В план"
                  aria-label={`В план: ${step.text}`}
                  onClick={() =>
                    newTask(today, {
                      title: step.text,
                      goal: { goal: goal.id, step: step.id },
                    })
                  }
                >
                  <Icon name="calendar-days" />
                </button>
              )}
              <button
                type="button"
                className="icon-button"
                aria-label={`Удалить шаг: ${step.text}`}
                onClick={() =>
                  changeWithUndo(
                    changeSteps((steps) =>
                      steps.filter((s) => s.id !== step.id),
                    ),
                    `Шаг «${step.text}» удалён`,
                  )
                }
              >
                <Icon name="x" />
              </button>
            </li>
          );
        })}
      </ul>
      <form onSubmit={addStep}>
        <Icon name="plus" />
        <input
          aria-label={`Новый шаг: ${goal.title}`}
          placeholder="Добавить шаг"
          enterKeyHint="done"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </form>
    </section>
  );
}
