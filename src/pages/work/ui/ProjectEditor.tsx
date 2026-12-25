import { useState, type SubmitEvent } from 'react';
import {
  changePlanner,
  changeWithUndo,
  ColorPicker,
  removeProject,
  saveProject,
  type Project,
} from '@/entities/planner/index.ts';
import { uid } from '@/shared/lib/index.ts';
import { Dialog, FormActions } from '@/shared/ui/index.ts';
import CurrencySelect from './CurrencySelect.tsx';
import DecimalInput from './DecimalInput.tsx';

// A project without an id is not saved yet.
export type ProjectDraft = Omit<Project, 'id'> & { id?: string };

interface Props {
  draft: ProjectDraft;
  onClose: () => void;
}

export default function ProjectEditor({ draft, onClose }: Props) {
  const [project, setProject] = useState(draft);
  const patch = (change: Partial<ProjectDraft>) =>
    setProject({ ...project, ...change });
  const name = project.name.trim();

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (!name) return;
    const saved = {
      ...project,
      name,
      client: project.client.trim(),
      rate: project.rate || null,
      id: project.id ?? uid(),
    };
    changePlanner((planner) => saveProject(planner, saved));
    onClose();
  };
  const { id } = draft;
  const remove = id
    ? () => {
        changeWithUndo(
          (planner) => removeProject(planner, id),
          `Project “${draft.name}” deleted, its tasks and time stay`,
        );
        onClose();
      }
    : undefined;

  return (
    <Dialog title={project.id ? 'Project' : 'New project'} onClose={onClose}>
      <form onSubmit={submit}>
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
        <FormActions ready={name !== ''} onRemove={remove} />
      </form>
    </Dialog>
  );
}
