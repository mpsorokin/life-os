import { useState, type SubmitEvent } from 'react';
import {
  changePlanner,
  changeWithUndo,
  COLORS,
  CURRENCIES,
  CURRENCY_IDS,
  removeProject,
  saveProject,
  type Project,
} from '@/entities/planner/index.ts';
import { uid } from '@/shared/lib/index.ts';
import { Dialog } from '@/shared/ui/index.ts';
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
  const remove = (id: string) => {
    changeWithUndo(
      (planner) => removeProject(planner, id),
      `Проект «${draft.name}» удалён, дела и время остались`,
    );
    onClose();
  };

  return (
    <Dialog title={project.id ? 'Проект' : 'Новый проект'} onClose={onClose}>
      <form onSubmit={submit}>
        <label>
          Название
          <input
            autoFocus
            value={project.name}
            onChange={(event) => patch({ name: event.target.value })}
          />
        </label>
        <label>
          Заказчик
          <input
            value={project.client}
            placeholder="Попадёт в счёт"
            onChange={(event) => patch({ client: event.target.value })}
          />
        </label>
        <div className="form-pair">
          <label>
            Ставка в час
            <DecimalInput
              label="Ставка в час"
              value={project.rate}
              scale={100}
              placeholder="без ставки"
              onChange={(rate) => patch({ rate })}
            />
          </label>
          <label>
            Валюта
            <select
              value={project.currency}
              onChange={({ target: { value } }) =>
                patch({
                  currency: CURRENCY_IDS.find((id) => id === value) ?? 'RUB',
                })
              }
            >
              {CURRENCY_IDS.map((id) => (
                <option key={id} value={id}>
                  {CURRENCIES[id]} {id}
                </option>
              ))}
            </select>
          </label>
        </div>
        <fieldset>
          <legend>Цвет</legend>
          <div className="accents">
            {COLORS.map(([label, value]) => (
              <button
                type="button"
                key={value}
                aria-label={label}
                aria-pressed={project.color === value}
                onClick={() => patch({ color: value })}
              >
                <i style={{ background: value }} />
              </button>
            ))}
          </div>
        </fieldset>
        {project.id && (
          <label className="form-check">
            <input
              type="checkbox"
              checked={project.archived}
              onChange={(event) => patch({ archived: event.target.checked })}
            />
            В архиве
          </label>
        )}
        <div className="form-actions">
          <button type="submit" className="btn" disabled={!name}>
            {project.id ? 'Сохранить' : 'Добавить'}
          </button>
          {project.id && (
            <button
              type="button"
              className="btn soft"
              onClick={() => project.id && remove(project.id)}
            >
              Удалить
            </button>
          )}
        </div>
      </form>
    </Dialog>
  );
}
