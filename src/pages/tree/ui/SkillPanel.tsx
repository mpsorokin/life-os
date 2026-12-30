import { useState, type SubmitEvent } from 'react';
import {
  changePlanner,
  CourseText,
  isStrict,
  lockedBy,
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
import { Icon, IconButton } from '@/shared/ui/index.ts';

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
        <IconButton
          icon="pencil"
          label={`Edit the skill: ${skill.name}`}
          onClick={onEdit}
        />
      </div>
      {skill.note && <p className="muted">{skill.note}</p>}
      <CourseText id={skill.id} name={skill.name} />
      {locked && (
        <p className="box skill-lock">
          <Icon name="lock" />
          <span>
            First:
            {lockedBy(skill, tree.skills).map(({ id, name }) => (
              <button
                type="button"
                key={id}
                className="link-button"
                onClick={() => props.onSelect(id)}
              >
                {name}
              </button>
            ))}
            <small>
              {isStrict(skill.id)
                ? 'It opens once everything before it is done.'
                : 'If you know some of it already, tick its steps: that opens it.'}
            </small>
          </span>
        </p>
      )}
      <SkillSteps skill={skill}>
        {(step) => (
          <div>
            <b>{step.text}</b>
            <CourseText id={step.id} name={step.text} />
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
        <IconButton
          icon="plus"
          label="Add a step"
          type="submit"
          disabled={!text.trim()}
        />
      </form>
    </section>
  );
}
