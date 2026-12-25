import { useState, type SubmitEvent } from 'react';
import {
  changeGoal,
  changePlanner,
  changeWithUndo,
  setGoalStep,
  taskOfStep,
  type Goal,
  type GoalStep,
  type Planner,
} from '@/entities/planner/index.ts';
import { editTask, newTask, whenLabel } from '@/features/edit-task/index.ts';
import { MONTH_NAMES, uid } from '@/shared/lib/index.ts';
import { CheckButton, Icon } from '@/shared/ui/index.ts';

interface Props {
  goal: Goal;
  planner: Planner;
  today: string;
}

// The steps of the goal itself
export default function GoalSteps({ goal, planner, today }: Props) {
  const [text, setText] = useState('');

  const changeSteps =
    (change: (steps: GoalStep[]) => GoalStep[]) => (p: Planner) =>
      changeGoal(p, goal.id, (saved) => ({
        ...saved,
        steps: change(saved.steps),
      }));
  const patchStep = (id: string, patch: Partial<GoalStep>) =>
    changePlanner(
      changeSteps((steps) =>
        steps.map((step) => (step.id === id ? { ...step, ...patch } : step)),
      ),
    );

  const addStep = (event: SubmitEvent) => {
    event.preventDefault();
    const step = { id: uid(), text: text.trim(), month: null, done: false };
    if (!step.text) return;
    changePlanner(changeSteps((steps) => [...steps, step]));
    setText('');
  };

  return (
    <section className="card goal-steps" aria-label="Steps">
      <h2>Steps</h2>
      <ul>
        {goal.steps.map((step) => {
          const planned = taskOfStep(planner, {
            kind: 'goal',
            owner: goal.id,
            step: step.id,
          });
          return (
            <li
              key={step.id}
              id={step.id}
              tabIndex={-1}
              data-done={step.done || undefined}
            >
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
                    Planned: {whenLabel({ ...planned, time: null })}
                  </small>
                )}
              </div>
              <select
                aria-label={`Month: ${step.text}`}
                value={step.month ?? ''}
                onChange={(event) =>
                  patchStep(step.id, {
                    month: Number(event.target.value) || null,
                  })
                }
              >
                <option value="">month</option>
                {MONTH_NAMES.map((name, i) => (
                  <option key={name} value={i + 1}>
                    {name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="goal-optional"
                aria-label={`${step.optional ? 'Optional' : 'Required'}: ${step.text}`}
                title="Only required steps count towards the goal"
                onClick={() =>
                  patchStep(step.id, { optional: !step.optional || undefined })
                }
              >
                {step.optional ? 'Optional' : 'Required'}
              </button>
              {!step.done && (
                <button
                  type="button"
                  className="icon-button"
                  title={planned ? 'Open the task' : 'Plan'}
                  aria-label={`${planned ? 'Open the task' : 'Plan'}: ${step.text}`}
                  onClick={() =>
                    planned
                      ? editTask(planned)
                      : newTask(today, {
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
                aria-label={`Delete the step: ${step.text}`}
                onClick={() =>
                  changeWithUndo(
                    changeSteps((steps) =>
                      steps.filter((s) => s.id !== step.id),
                    ),
                    `Step “${step.text}” deleted`,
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
          aria-label={`New step: ${goal.title}`}
          placeholder="Add a step"
          enterKeyHint="done"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </form>
    </section>
  );
}
