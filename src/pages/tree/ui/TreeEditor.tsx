import { useState, type SubmitEvent } from 'react';
import {
  changePlanner,
  changeWithUndo,
  DirectionPicker,
  removeTree,
  saveTree,
  type Direction,
  type Tree,
} from '@/entities/planner/index.ts';
import { uid } from '@/shared/lib/index.ts';
import { Dialog, FormActions } from '@/shared/ui/index.ts';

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

  const remove = tree
    ? () => {
        changeWithUndo(
          (p) => removeTree(p, tree.id),
          `Roadmap “${tree.name}” deleted`,
        );
        onClose();
      }
    : undefined;

  return (
    <Dialog title={tree ? 'Roadmap' : 'New roadmap'} onClose={onClose}>
      <form onSubmit={submit}>
        <label>
          Name
          <input
            autoFocus
            value={name}
            placeholder="For example, English"
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <DirectionPicker value={dir} onChange={setDir} />
        <FormActions ready={name.trim() !== ''} onRemove={remove} />
      </form>
    </Dialog>
  );
}
