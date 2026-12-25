import {
  descendantsOf,
  removeSkill,
  saveSkill,
  useEditor,
  type Draft,
  type Skill,
  type Step,
  type Tree,
} from '@/entities/planner/index.ts';
import { uid } from '@/shared/lib/index.ts';
import { Dialog, FormActions, Icon, SKILL_ICONS } from '@/shared/ui/index.ts';

interface Props {
  tree: Tree;
  skill?: Skill;
  parent?: string; // what the new skill grows from
  onClose: () => void;
  onSaved: (id: string) => void;
}

const emptyStep = (): Step => ({ id: uid(), text: '', done: false });
const filledSteps = (steps: Step[]) =>
  steps
    .map((step) => ({ ...step, text: step.text.trim() }))
    .filter((step) => step.text);

export default function SkillEditor(props: Props) {
  const { tree, parent, onClose, onSaved } = props;
  const editor = useEditor<Draft<Skill>>(
    () =>
      props.skill ?? {
        name: '',
        icon: 'star',
        note: '',
        requires: parent ? [parent] : [],
        steps: [emptyStep()],
      },
    {
      isReady: ({ name, steps }) =>
        name.trim() !== '' && filledSteps(steps).length > 0,
      save: (value, id) => (p) =>
        saveSkill(p, tree.id, {
          ...value,
          id,
          name: value.name.trim(),
          note: value.note.trim(),
          steps: filledSteps(value.steps),
        }),
      remove: (id) => (p) => removeSkill(p, tree.id, id),
      removed: `Skill “${props.skill?.name}” deleted`,
      onSaved,
      onClose,
    },
  );
  const { value: skill, patch } = editor;

  // A skill cannot require itself or anything that grows from it.
  const { id: ownId } = skill;
  const below = ownId ? descendantsOf(ownId, tree.skills) : new Set<string>();
  const parents = tree.skills.filter(
    ({ id }) => id !== ownId && !below.has(id),
  );

  return (
    <Dialog title={props.skill ? 'Skill' : 'New skill'} onClose={onClose}>
      <form onSubmit={editor.submit}>
        <label>
          Name
          <input
            autoFocus
            value={skill.name}
            onChange={(event) => patch({ name: event.target.value })}
          />
        </label>
        <label>
          Note
          <input
            value={skill.note}
            placeholder="What it is for"
            onChange={(event) => patch({ note: event.target.value })}
          />
        </label>
        <fieldset>
          <legend>Steps: the skill is learned when all are done</legend>
          <ul className="step-fields">
            {skill.steps.map((step, i) => (
              <li key={step.id}>
                <input
                  aria-label={`Step ${i + 1}`}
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
                  aria-label={`Remove step ${i + 1}`}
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
            Add a step
          </button>
        </fieldset>
        {parents.length > 0 && (
          <fieldset>
            <legend>Opens after</legend>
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
          <legend>Icon</legend>
          <div className="icon-picker">
            {SKILL_ICONS.map((name) => (
              <button
                type="button"
                key={name}
                aria-label={`Icon ${name}`}
                aria-pressed={skill.icon === name}
                onClick={() => patch({ icon: name })}
              >
                <Icon name={name} />
              </button>
            ))}
          </div>
        </fieldset>
        <FormActions ready={editor.ready} onRemove={editor.remove} />
      </form>
    </Dialog>
  );
}
