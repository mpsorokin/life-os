import { useState, type SubmitEvent } from 'react';
import {
  changePlanner,
  missingFor,
  saveSkill,
  statusOf,
  type Planner,
  type Skill,
  type Step,
  type Tree,
} from '@/entities/planner/index.ts';
import { SkillSteps } from '@/features/check-step/index.ts';
import { newTask, whenLabel } from '@/features/edit-task/index.ts';
import { uid } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';

interface Props {
  planner: Planner;
  tree: Tree;
  skill: Skill;
  today: string;
  onEdit: () => void;
  onSelect: (id: string) => void;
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
    if (task) return <span>Planned: {whenLabel({ ...task, time: null })}</span>;
    return (
      <button
        type="button"
        aria-label={`Plan: ${step.text}`}
        onClick={() =>
          newTask(today, {
            title: step.text,
            dir: tree.dir,
            step: { skill: skill.id, step: step.id },
          })
        }
      >
        <Icon name="calendar" />
        Plan
      </button>
    );
  };

  return (
    <section id={skill.id} tabIndex={-1} className="card skill">
      <div className="card-top">
        <h2>{skill.name}</h2>
        <button
          type="button"
          className="icon-button"
          aria-label={`Edit the skill: ${skill.name}`}
          onClick={onEdit}
        >
          <Icon name="pencil" />
        </button>
      </div>
      {skill.note && <p className="muted">{skill.note}</p>}
      {locked && (
        <p className="skill-lock">
          <Icon name="lock" />
          <span>
            First:
            {missingFor(skill, tree.skills).map(({ id, name }) => (
              <button type="button" key={id} onClick={() => props.onSelect(id)}>
                {name}
              </button>
            ))}
            <small>
              If you know some of it already, tick its steps: that opens it.
            </small>
          </span>
        </p>
      )}
      <SkillSteps skill={skill}>
        {(step) => (
          <div>
            <b>{step.text}</b>
            {!step.done && plan(step)}
          </div>
        )}
      </SkillSteps>
      <form className="step-new" onSubmit={addStep}>
        <input
          className="field"
          aria-label="New step"
          placeholder="Add a step"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <button
          type="submit"
          className="icon-button"
          aria-label="Add a step"
          disabled={!text.trim()}
        >
          <Icon name="plus" />
        </button>
      </form>
    </section>
  );
}
