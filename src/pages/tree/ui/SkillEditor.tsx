import { useState, type SubmitEvent } from 'react';
import {
  changePlanner,
  changeWithUndo,
  descendantsOf,
  removeSkill,
  saveSkill,
  type Skill,
  type Tree,
} from '@/entities/planner/index.ts';
import { uid } from '@/shared/lib/index.ts';
import { Dialog, Icon, SKILL_ICONS } from '@/shared/ui/index.ts';

interface Props {
  tree: Tree;
  skill?: Skill;
  parent?: string; // what the new skill grows from
  onClose: () => void;
  onSaved: (id: string) => void;
}

const emptyStep = () => ({ id: uid(), text: '', done: false });

export default function SkillEditor(props: Props) {
  const { tree, parent, onClose, onSaved } = props;
  const [skill, setSkill] = useState<Skill>(
    () =>
      props.skill ?? {
        id: uid(),
        name: '',
        icon: 'star',
        note: '',
        requires: parent ? [parent] : [],
        steps: [emptyStep()],
      },
  );
  const patch = (change: Partial<Skill>) => setSkill({ ...skill, ...change });

  // A skill cannot require itself or anything that grows from it.
  const below = descendantsOf(skill.id, tree.skills);
  const parents = tree.skills.filter(
    (s) => s.id !== skill.id && !below.has(s.id),
  );
  const steps = skill.steps
    .map((step) => ({ ...step, text: step.text.trim() }))
    .filter((step) => step.text);
  const valid = skill.name.trim() !== '' && steps.length > 0;

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (!valid) return;
    changePlanner((p) =>
      saveSkill(p, tree.id, {
        ...skill,
        name: skill.name.trim(),
        note: skill.note.trim(),
        steps,
      }),
    );
    onSaved(skill.id);
    onClose();
  };

  return (
    <Dialog title={props.skill ? 'Навык' : 'Новый навык'} onClose={onClose}>
      <form onSubmit={submit}>
        <label>
          Название
          <input
            autoFocus
            value={skill.name}
            onChange={(event) => patch({ name: event.target.value })}
          />
        </label>
        <label>
          Заметка
          <input
            value={skill.note}
            placeholder="Зачем он нужен"
            onChange={(event) => patch({ note: event.target.value })}
          />
        </label>
        <fieldset>
          <legend>Шаги: навык выучен, когда закрыты все</legend>
          <ul className="step-fields">
            {skill.steps.map((step, i) => (
              <li key={step.id}>
                <input
                  aria-label={`Шаг ${i + 1}`}
                  value={step.text}
                  onChange={(event) =>
                    patch({
                      steps: skill.steps.map((s) =>
                        s.id === step.id
                          ? { ...s, text: event.target.value }
                          : s,
                      ),
                    })
                  }
                />
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Убрать шаг ${i + 1}`}
                  onClick={() =>
                    patch({
                      steps: skill.steps.filter((s) => s.id !== step.id),
                    })
                  }
                >
                  <Icon name="x" />
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="add"
            onClick={() => patch({ steps: [...skill.steps, emptyStep()] })}
          >
            <Icon name="plus" />
            Ещё шаг
          </button>
        </fieldset>
        {parents.length > 0 && (
          <fieldset>
            <legend>Откроется после</legend>
            <div className="skill-parents">
              {parents.map((s) => (
                <label key={s.id} className="form-check">
                  <input
                    type="checkbox"
                    checked={skill.requires.includes(s.id)}
                    onChange={(event) =>
                      patch({
                        requires: event.target.checked
                          ? [...skill.requires, s.id]
                          : skill.requires.filter((id) => id !== s.id),
                      })
                    }
                  />
                  {s.name}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <fieldset>
          <legend>Значок</legend>
          <div className="icon-picker">
            {SKILL_ICONS.map((name) => (
              <button
                type="button"
                key={name}
                aria-label={`Значок ${name}`}
                aria-pressed={skill.icon === name}
                onClick={() => patch({ icon: name })}
              >
                <Icon name={name} />
              </button>
            ))}
          </div>
        </fieldset>
        <div className="form-actions">
          <button type="submit" className="btn" disabled={!valid}>
            {props.skill ? 'Сохранить' : 'Добавить'}
          </button>
          {props.skill && (
            <button
              type="button"
              className="btn soft"
              onClick={() => {
                changeWithUndo(
                  (p) => removeSkill(p, tree.id, skill.id),
                  `Навык «${props.skill?.name}» удалён`,
                );
                onClose();
              }}
            >
              Удалить
            </button>
          )}
        </div>
      </form>
    </Dialog>
  );
}
