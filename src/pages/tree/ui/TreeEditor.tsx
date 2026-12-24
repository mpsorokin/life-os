import { useState, type SubmitEvent } from 'react';
import {
  changePlanner,
  changeWithUndo,
  DIRECTION_IDS,
  DIRECTIONS,
  removeTree,
  saveTree,
  type Direction,
  type Tree,
} from '@/entities/planner/index.ts';
import { uid } from '@/shared/lib/index.ts';
import { color, Dialog } from '@/shared/ui/index.ts';

interface Props {
  tree?: Tree;
  onClose: () => void;
  onSaved: (id: string) => void;
}

export default function TreeEditor({ tree, onClose, onSaved }: Props) {
  const [name, setName] = useState(tree?.name ?? '');
  const [dir, setDir] = useState<Direction>(tree?.dir ?? 'life');

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    const id = tree?.id ?? uid();
    changePlanner((p) =>
      saveTree(p, { id, name: name.trim(), dir, skills: tree?.skills ?? [] }),
    );
    onSaved(id);
    onClose();
  };

  return (
    <Dialog title={tree ? 'Дерево' : 'Новое дерево'} onClose={onClose}>
      <form onSubmit={submit}>
        <label>
          Название
          <input
            autoFocus
            value={name}
            placeholder="Например, английский"
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <fieldset>
          <legend>Направление</legend>
          <div className="chips">
            {DIRECTION_IDS.map((id) => (
              <button
                type="button"
                key={id}
                className="tinted"
                style={color(DIRECTIONS[id].color)}
                aria-pressed={dir === id}
                onClick={() => setDir(id)}
              >
                <i className="dot" />
                {DIRECTIONS[id].name}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="form-actions">
          <button type="submit" className="btn" disabled={!name.trim()}>
            {tree ? 'Сохранить' : 'Создать'}
          </button>
          {tree && (
            <button
              type="button"
              className="btn soft"
              onClick={() => {
                changeWithUndo(
                  (p) => removeTree(p, tree.id),
                  `Дерево «${tree.name}» удалено`,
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
