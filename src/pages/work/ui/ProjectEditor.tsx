import {
  ColorPicker,
  removeProject,
  saveProject,
  useEditor,
  type Draft,
  type Project,
} from '@/entities/planner/index.ts';
import { Dialog, FormActions } from '@/shared/ui/index.ts';
import CurrencySelect from './CurrencySelect.tsx';
import DecimalInput from './DecimalInput.tsx';

export type ProjectDraft = Draft<Project>;

interface Props {
  draft: ProjectDraft;
  onClose: () => void;
}

export default function ProjectEditor({ draft, onClose }: Props) {
  const editor = useEditor(draft, {
    isReady: ({ name }) => name.trim() !== '',
    save: (value, id) => (planner) =>
      saveProject(planner, {
        ...value,
        id,
        name: value.name.trim(),
        client: value.client.trim(),
        rate: value.rate || null,
      }),
    remove: (id) => (planner) => removeProject(planner, id),
    removed: `Project “${draft.name}” deleted, its tasks and time stay`,
    onClose,
  });
  const { value: project, patch } = editor;

  return (
    <Dialog title={project.id ? 'Project' : 'New project'} onClose={onClose}>
      <form onSubmit={editor.submit}>
        <label>
          Name
          <input
            autoFocus
            value={project.name}
            onChange={(event) => patch({ name: event.target.value })}
          />
        </label>
        <label>
          Client
          <input
            value={project.client}
            placeholder="Goes on the invoice"
            onChange={(event) => patch({ client: event.target.value })}
          />
        </label>
        <div className="form-pair">
          <label>
            Hourly rate
            <DecimalInput
              label="Hourly rate"
              value={project.rate}
              scale={100}
              placeholder="no rate"
              onChange={(rate) => patch({ rate })}
            />
          </label>
          <CurrencySelect
            value={project.currency}
            onChange={(currency) => patch({ currency })}
          />
        </div>
        <ColorPicker
          value={project.color}
          onChange={(color) => patch({ color })}
        />
        {project.id && (
          <label className="form-check">
            <input
              type="checkbox"
              checked={project.archived}
              onChange={(event) => patch({ archived: event.target.checked })}
            />
            Archived
          </label>
        )}
        <FormActions ready={editor.ready} onRemove={editor.remove} />
      </form>
    </Dialog>
  );
}
