import { useState } from 'react';
import { DIRECTIONS, statusOf, usePlanner } from '@/entities/planner/index.ts';
import { toDay, useNow } from '@/shared/lib/index.ts';
import { color, Icon } from '@/shared/ui/index.ts';
import SkillEditor from './SkillEditor.tsx';
import SkillPanel from './SkillPanel.tsx';
import TreeEditor from './TreeEditor.tsx';
import TreeMap from './TreeMap.tsx';
import './tree.css';

// Which dialog is open: tree or skill, a new one or the selected one (edit)
type Editing = 'new-tree' | 'edit-tree' | 'new-skill' | 'edit-skill' | null;

export default function TreePage() {
  const today = toDay(useNow());
  const planner = usePlanner(today);
  const [treeId, setTreeId] = useState<string | null>(null);
  const [skillId, setSkillId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Editing>(null);

  const tree = planner.trees.find((t) => t.id === treeId) ?? planner.trees[0];
  const skills = tree?.skills ?? [];
  const skill =
    skills.find((s) => s.id === skillId) ??
    skills.find((s) => statusOf(s, skills) === 'started') ??
    skills[0];
  const close = () => setEditing(null);

  return (
    <>
      <div className="page-head">
        <h1>Дерево</h1>
        <div className="head-actions">
          {planner.trees.length > 0 && (
            <div
              className="segment tree-tabs"
              role="group"
              aria-label="Деревья"
            >
              {planner.trees.map((t) => (
                <button
                  type="button"
                  key={t.id}
                  aria-pressed={t.id === tree?.id}
                  onClick={() => {
                    setTreeId(t.id);
                    setSkillId(null);
                  }}
                >
                  {t.name}
                </button>
              ))}
            </div>
          )}
          {tree && (
            <button
              type="button"
              className="icon-button"
              aria-label={`Изменить дерево: ${tree.name}`}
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
            Новое дерево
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
                В этом дереве пока нет навыков. Начните с основы, от неё
                вырастут остальные.
              </p>
            )}
            <button
              type="button"
              className="add"
              onClick={() => setEditing('new-skill')}
            >
              <Icon name="plus" />
              Добавить навык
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
          Деревьев нет. Создайте первое: например, «Английский» или «Гитара».
        </p>
      )}

      {editing === 'new-tree' && (
        <TreeEditor
          onClose={close}
          onSaved={(id) => {
            setTreeId(id);
            setSkillId(null);
          }}
        />
      )}
      {editing === 'edit-tree' && tree && (
        <TreeEditor tree={tree} onClose={close} onSaved={setTreeId} />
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
