import { Link } from 'react-router';
import {
  CourseText,
  isCourseSkill,
  linkedSkills,
  type Goal,
  type Planner,
} from '@/entities/planner/index.ts';
import { useCatalog } from '@/entities/reading/index.ts';
import { SkillSteps } from '@/features/check-step/index.ts';
import { pathTo } from '@/shared/config/index.ts';
import { counted } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';

// The skills a goal needs. They belong to the roadmaps, so a step done here is done
// there and in every other goal with this skill.
export default function GoalSkills(props: { goal: Goal; planner: Planner }) {
  const skills = linkedSkills(props.planner, props.goal);
  const docs = useCatalog(skills.some(({ skill }) => isCourseSkill(skill.id)));
  const available = new Set(docs.map(({ id }) => id));
  if (skills.length === 0) return null;
  return (
    <section className="card goal-steps" aria-label="Skills">
      <h2>Skills</h2>
      {skills.map(({ skill, status, waits }) => {
        const done = skill.steps.filter((step) => step.done).length;
        const course = isCourseSkill(skill.id);
        return (
          <div className="goal-skill" key={skill.id}>
            <details open={status === 'started'}>
              <summary>
                <Icon
                  name={
                    status === 'learned'
                      ? 'check'
                      : status === 'locked'
                        ? 'lock'
                        : skill.icon
                  }
                />
                <b>{skill.name}</b>
                <span>
                  {done} of {counted(skill.steps.length, 'step')}
                </span>
              </summary>
              {waits.length > 0 && (
                <p className="box goal-lock">
                  Opens after:{' '}
                  {waits.map((other, i) => (
                    <span key={other.id}>
                      {i > 0 && ', '}
                      <Link to={pathTo.skill(other.id)}>{other.name}</Link>
                    </span>
                  ))}
                </p>
              )}
              <SkillSteps skill={skill}>
                {({ id, text }) => (
                  <>
                    <div className="goal-step">
                      <span>{text}</span>
                    </div>
                    {course && (
                      <CourseText id={id} name={text} available={available} />
                    )}
                  </>
                )}
              </SkillSteps>
              <Link className="add" to={pathTo.skill(skill.id)}>
                <Icon name="network" />
                Open in the roadmap
              </Link>
            </details>
            {course && (
              <CourseText
                id={skill.id}
                name={skill.name}
                available={available}
              />
            )}
          </div>
        );
      })}
    </section>
  );
}
