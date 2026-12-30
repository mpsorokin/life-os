import { useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import {
  DIRECTIONS,
  nextInTree,
  planOfPart,
  shownTrees,
  statusOf,
  usePlanner,
} from '@/entities/planner/index.ts';
import { PlanButtons } from '@/features/edit-task/index.ts';
import {
  PHONE,
  useFocusNext,
  useMedia,
  usePicked,
  useToday,
} from '@/shared/lib/index.ts';
import {
  color,
  Icon,
  IconButton,
  PageHead,
  Segment,
} from '@/shared/ui/index.ts';
import { GoalsTabs } from '@/widgets/section-tabs/index.ts';
import SkillEditor from './SkillEditor.tsx';
import SkillList from './SkillList.tsx';
import SkillPanel from './SkillPanel.tsx';
import TreeEditor from './TreeEditor.tsx';
import TreeMap from './TreeMap.tsx';
import './tree.css';

// Which dialog is open: tree or skill, a new one or the selected one (edit)
type Editing = 'new-tree' | 'edit-tree' | 'new-skill' | 'edit-skill' | null;

const VIEWS = [
  ['map', 'Map'],
  ['list', 'Stages'],
] as const;
type View = (typeof VIEWS)[number][0];

// The open roadmap is in the address: ?tree=id. A skill found by search is there
// too: ?skill=id, and its roadmap opens with it.
export default function TreePage() {
  const today = useToday();
  const planner = usePlanner(today);
  const [params, setParams] = useSearchParams();
  const { asked, id: skillId, pick } = usePicked('skill');
  const [editing, setEditing] = useState<Editing>(null);
  const isPhone = useMedia(PHONE);
  const root = useRef<HTMLDivElement>(null);
  const focusNext = useFocusNext(root);
  const [chosen, setChosen] = useState<View | null>(null);
  const view = chosen ?? (isPhone ? 'list' : 'map');

  const shown = shownTrees(planner);
  const tree =
    planner.trees.find((t) => t.skills.some(({ id }) => id === asked)) ??
    planner.trees.find((t) => t.id === params.get('tree')) ??
    shown[0];
  // A hidden one is opened by a link from a goal that needs it.
  const listed = planner.trees.filter((t) => shown.includes(t) || t === tree);
  const skills = tree?.skills ?? [];
  const skill =
    skills.find((s) => s.id === skillId) ??
    skills.find((s) => statusOf(s, skills) === 'started') ??
    skills[0];
  const openTree = (id: string) =>
    void setParams({ tree: id }, { replace: true, preventScrollReset: true });
  const close = () => setEditing(null);
  const next = tree && nextInTree(planner, tree);
  const panel = tree && skill && (
    <SkillPanel
      key={skill.id}
      planner={planner}
      tree={tree}
      skill={skill}
      today={today}
      onEdit={() => setEditing('edit-skill')}
      onSelect={(id) => {
        pick(id);
        focusNext(`#${CSS.escape(id)}`);
      }}
    />
  );

  return (
    <>
      <PageHead title="Roadmaps">
        <GoalsTabs />
        {listed.length > 0 && (
          <div className="tree-tabs">
            <Segment
              label="Roadmap"
              options={listed.map((t) => [t.id, t.name] as const)}
              value={tree?.id}
              onChange={openTree}
            />
          </div>
        )}
        {tree && (
          <IconButton
            icon="pencil"
            label={`Edit the roadmap: ${tree.name}`}
            onClick={() => setEditing('edit-tree')}
          />
        )}
        <button
          type="button"
          className="btn soft"
          onClick={() => setEditing('new-tree')}
        >
          New roadmap
        </button>
      </PageHead>

      {tree ? (
        <div
          className="tree tinted"
          ref={root}
          data-view={view}
          style={color(DIRECTIONS[tree.dir].color)}
        >
          {next && next.waits.length === 0 && (
            <section className="card tree-next" aria-label="Next step">
              <p>
                <span>Next step, {next.of}</span>
                <b>{next.text}</b>
              </p>
              <PlanButtons
                planner={planner}
                item={planOfPart(next)}
                today={today}
              />
            </section>
          )}
          <section className="card tree-card">
            {skills.length > 0 && (
              <Segment
                label="Roadmap view"
                options={VIEWS}
                value={view}
                onChange={setChosen}
              />
            )}
            {skills.length > 0 && view === 'list' ? (
              <SkillList
                key={tree.id}
                skills={skills}
                selected={skill?.id}
                onSelect={pick}
              >
                {panel}
              </SkillList>
            ) : skills.length > 0 ? (
              <TreeMap
                key={tree.id}
                skills={skills}
                selected={skill?.id}
                onSelect={pick}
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
          {view === 'map' && panel}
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
          onSaved={pick}
        />
      )}
      {editing === 'edit-skill' && tree && skill && (
        <SkillEditor tree={tree} skill={skill} onClose={close} onSaved={pick} />
      )}
    </>
  );
}
