import {
  isLearned,
  loopOf,
  missingFor,
  shownTrees,
  type Planner,
  type Skill,
} from '@/entities/planner/index.ts';
import { Check, Fold, Icon } from '@/shared/ui/index.ts';

interface Props {
  planner: Planner;
  chosen: string[];
  onChange: (skills: string[]) => void;
}

const names = (skills: Skill[]) => skills.map(({ name }) => name).join(', ');

// Skills the goal needs. A skill stays in its roadmap and may serve several goals.
export default function SkillPicker({ planner, chosen, onChange }: Props) {
  const shown = shownTrees(planner);
  const all = planner.trees.flatMap(({ skills }) =>
    skills.map((skill) => ({ skill, skills })),
  );
  const picked = all.filter(({ skill }) => chosen.includes(skill.id));
  const loops = [
    ...new Set(
      picked
        .map(({ skill, skills }) => names(loopOf(skill, skills)))
        .filter(Boolean),
    ),
  ];
  // What has to be learned first and is not in the goal, however far it is
  const before = new Map<string, Skill>();
  const queue = picked.flatMap(({ skill, skills }) =>
    isLearned(skill) ? [] : [{ skill, skills }],
  );
  for (let next = queue.pop(); next; next = queue.pop())
    for (const skill of missingFor(next.skill, next.skills))
      if (!before.has(skill.id) && !chosen.includes(skill.id)) {
        before.set(skill.id, skill);
        queue.push({ skill, skills: next.skills });
      }

  return (
    <Fold
      title={`Skills from the roadmaps: ${picked.length || 'none'}`}
      className="goal-links"
    >
      {() => (
        <>
          {planner.trees
            .filter(
              // A hidden one stays while the goal needs something of it.
              (tree) =>
                shown.includes(tree)
                  ? tree.skills.length > 0
                  : tree.skills.some(({ id }) => chosen.includes(id)),
            )
            .map((tree) => (
              <fieldset key={tree.id}>
                <legend>{tree.name}</legend>
                {tree.skills.map((skill) => {
                  const waits = isLearned(skill)
                    ? []
                    : missingFor(skill, tree.skills);
                  return (
                    <Check
                      key={skill.id}
                      checked={chosen.includes(skill.id)}
                      onChange={(on) =>
                        onChange(
                          on
                            ? [...chosen, skill.id]
                            : chosen.filter((id) => id !== skill.id),
                        )
                      }
                    >
                      <span>
                        {skill.name}
                        {waits.length > 0 && (
                          <small>First: {names(waits)}</small>
                        )}
                      </span>
                    </Check>
                  );
                })}
              </fieldset>
            ))}
          {loops.map((loop) => (
            <p key={loop} className="box goal-warning">
              <Icon name="triangle-alert" />
              These skills wait for each other: {loop}. Change what they open
              after.
            </p>
          ))}
          {before.size > 0 && (
            <div className="box goal-warning">
              <Icon name="lock" />
              <p>
                To be learned first and not in the goal:{' '}
                {names([...before.values()])}.
              </p>
              <button
                type="button"
                className="btn soft"
                onClick={() => onChange([...chosen, ...before.keys()])}
              >
                Add them
              </button>
            </div>
          )}
        </>
      )}
    </Fold>
  );
}
