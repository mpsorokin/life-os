import { useState } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import { DIRECTIONS, statusOf, usePlanner } from '@/entities/planner/index.ts';
import { toDay, useNow, useReveal } from '@/shared/lib/index.ts';
import { color, Icon, Segment } from '@/shared/ui/index.ts';
import { GoalsTabs } from '@/widgets/section-tabs/index.ts';
import SkillEditor from './SkillEditor.tsx';
import SkillPanel from './SkillPanel.tsx';
import TreeEditor from './TreeEditor.tsx';
import TreeMap from './TreeMap.tsx';
import './tree.css';

// Which dialog is open: tree or skill, a new one or the selected one (edit)
type Editing = 'new-tree' | 'edit-tree' | 'new-skill' | 'edit-skill' | null;

// The open roadmap is in the address: ?tree=id. A skill found by search is there
// too: ?skill=id, and its roadmap opens with it.
export default function TreePage() {
  const today = toDay(useNow());
  const planner = usePlanner(today);
  const { key } = useLocation();
  const [params, setParams] = useSearchParams();
  const asked = params.get('skill');
  // A skill picked by hand, until the address changes
  const [picked, setPicked] = useState<{ key: string; id: string } | null>(
    null,
  );
  const skillId = picked?.key === key ? picked.id : asked;
  const setSkillId = (id: string) => setPicked({ key, id });
  const [editing, setEditing] = useState<Editing>(null);

  const tree =
    planner.trees.find((t) => t.skills.some(({ id }) => id === asked)) ??
    planner.trees.find((t) => t.id === params.get('tree')) ??
    planner.trees[0];
  const skills = tree?.skills ?? [];
  const skill =
    skills.find((s) => s.id === skillId) ??
    skills.find((s) => statusOf(s, skills) === 'started') ??
    skills[0];
  useReveal(asked, key);
  const openTree = (id: string) =>
    void setParams({ tree: id }, { replace: true, preventScrollReset: true });
  const close = () => setEditing(null);

  return (
    <>
      <div className="page-head">
        <h1>Roadmaps</h1>
        <div className="head-actions">
          <GoalsTabs />
          {planner.trees.length > 0 && (
            <div className="tree-tabs">
              <Segment
                label="Roadmap"
                options={planner.trees.map((t) => [t.id, t.name] as const)}
                value={tree?.id}
                onChange={openTree}
              />
            </div>
          )}
          {tree && (
            <button
              type="button"
              className="icon-button"
              aria-label={`Edit the roadmap: ${tree.name}`}
              onClick={() => setEditing('edit-tree')}
            >
              <Icon name="pencil" />
            </button>
          )}
          <button
            type="button"
            className="btn soft"
            onClick={() => setEditing('new-tree')}
          >
            New roadmap
          </button>
        </div>
      </div>

      {tree ? (
        <div className="tree tinted" style={color(DIRECTIONS[tree.dir].color)}>
          <section className="card tree-card">
            {skills.length > 0 ? (
              <TreeMap
                key={tree.id}
                skills={skills}
                selected={skill?.id}
                onSelect={setSkillId}
              />
            ) : (
              <p className="muted">
                No skills in this roadmap yet. Start with the basics, the rest
                will grow from them.
              </p>
            )}
            <button
              type="button"
              className="add"
              onClick={() => setEditing('new-skill')}
            >
              <Icon name="plus" />
              Add a skill
            </button>
          </section>
          {skill && (
            <SkillPanel
              key={skill.id}
              planner={planner}
              tree={tree}
              skill={skill}
              today={today}
              onEdit={() => setEditing('edit-skill')}
            />
          )}
        </div>
      ) : (
        <p className="muted">
          No roadmaps yet. Create the first one: for example, “English” or
          “Guitar”.
        </p>
      )}

      {editing === 'new-tree' && (
        <TreeEditor onClose={close} onSaved={openTree} />
      )}
      {editing === 'edit-tree' && tree && (
        <TreeEditor tree={tree} onClose={close} onSaved={() => {}} />
      )}
      {editing === 'new-skill' && tree && (
        <SkillEditor
          tree={tree}
          parent={skill?.id}
          onClose={close}
          onSaved={setSkillId}
        />
      )}
      {editing === 'edit-skill' && tree && skill && (
        <SkillEditor
          tree={tree}
          skill={skill}
          onClose={close}
          onSaved={setSkillId}
        />
      )}
    </>
  );
}
