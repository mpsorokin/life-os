import type { ReactNode } from 'react';
import {
  changePlanner,
  setStep,
  type Skill,
  type Step,
} from '@/entities/planner/index.ts';
import { CheckButton } from '@/shared/ui/index.ts';

interface Props {
  skill: Skill;
  children: (step: Step) => ReactNode; // what stands beside the mark
}

// The steps of a skill. A step belongs to the roadmap, so it is done everywhere at once.
export const SkillSteps = ({ skill, children }: Props) => (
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
        {children(step)}
      </li>
    ))}
  </ul>
);
