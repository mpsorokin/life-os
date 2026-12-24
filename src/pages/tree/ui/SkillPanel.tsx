import { useState, type SubmitEvent } from 'react';
import {
  changePlanner,
  missingFor,
  saveSkill,
  setStep,
  statusOf,
  type Planner,
  type Skill,
  type Step,
  type Tree,
} from '@/entities/planner/index.ts';
import { newTask } from '@/features/edit-task/index.ts';
import { shortDate, uid } from '@/shared/lib/index.ts';
import { CheckButton, Icon } from '@/shared/ui/index.ts';

interface Props {
  planner: Planner;
  tree: Tree;
  skill: Skill;
  today: string;
  onEdit: () => void;
}

export default function SkillPanel(props: Props) {
  const { planner, tree, skill, today, onEdit } = props;
  const [text, setText] = useState('');
  const locked = statusOf(skill, tree.skills) === 'locked';

  const addStep = (event: SubmitEvent) => {
    event.preventDefault();
    const step = { id: uid(), text: text.trim(), done: false };
    if (!step.text) return;
    changePlanner((p) =>
      saveSkill(p, tree.id, { ...skill, steps: [...skill.steps, step] }),
    );
    setText('');
  };

  const plan = (step: Step) => {
    const task = planner.tasks.find(
      (t) => t.step?.skill === skill.id && t.step.step === step.id && !t.done,
    );
    if (task)
      return (
        <span>В плане: {task.date ? shortDate(task.date) : 'без даты'}</span>
      );
    return (
      <button
        type="button"
        aria-label={`В план: ${step.text}`}
        onClick={() =>
          newTask(today, {
            title: step.text,
            dir: tree.dir,
            step: { skill: skill.id, step: step.id },
          })
        }
      >
        <Icon name="calendar" />В план
      </button>
    );
  };

  return (
    <section className="card skill">
      <div className="card-top">
        <h2>{skill.name}</h2>
        <button
          type="button"
          className="icon-button"
          aria-label={`Изменить навык: ${skill.name}`}
          onClick={onEdit}
        >
          <Icon name="pencil" />
        </button>
      </div>
      {skill.note && <p className="muted">{skill.note}</p>}
      {locked && (
        <p className="skill-lock">
          <Icon name="lock" />
          Сначала:{' '}
          {missingFor(skill, tree.skills)
            .map((s) => s.name)
            .join(', ')}
        </p>
      )}
      <ul>
        {skill.steps.map((step) => (
          <li key={step.id} data-done={step.done || undefined}>
            <CheckButton
              checked={step.done}
              label={step.text}
              onToggle={() =>
                changePlanner((p) => setStep(p, skill.id, step.id, !step.done))
              }
            />
            <div>
              <b>{step.text}</b>
              {!step.done && plan(step)}
            </div>
          </li>
        ))}
      </ul>
      <form className="step-new" onSubmit={addStep}>
        <input
          aria-label="Новый шаг"
          placeholder="Добавить шаг"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <button
          type="submit"
          className="icon-button"
          aria-label="Добавить шаг"
          disabled={!text.trim()}
        >
          <Icon name="plus" />
        </button>
      </form>
    </section>
  );
}
