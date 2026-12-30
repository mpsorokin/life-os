import type { ReactNode } from 'react';
import {
  changePlanner,
  currentPlanner,
  isMarkedByInterview,
  isShut,
  setStep,
  type Skill,
  type Step,
} from '@/entities/planner/index.ts';
import { CheckButton, showToast } from '@/shared/ui/index.ts';

interface Props {
  skill: Skill;
  children: (step: Step) => ReactNode; // what stands beside the mark
}

function toggle(skill: Skill, step: Step): void {
  if (isMarkedByInterview(step.id))
    showToast('The result of the interview marks this step');
  else if (!step.done && isShut(currentPlanner(), skill.id))
    showToast('Not yet: everything before it has to be done first');
  else changePlanner((p) => setStep(p, skill.id, step.id, !step.done));
}

// The steps of a skill. A step belongs to the roadmap, so it is done everywhere at once.
export const SkillSteps = ({ skill, children }: Props) => (
  <ul>
    {skill.steps.map((step) => (
      <li key={step.id} data-done={step.done || undefined}>
        <CheckButton
          checked={step.done}
          label={step.text}
          onToggle={() => toggle(skill, step)}
        />
        {children(step)}
      </li>
    ))}
  </ul>
);
