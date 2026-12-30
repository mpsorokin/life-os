import {
  CourseHint,
  DirectionPicker,
  isCourse,
  removeTree,
  saveTree,
  useEditor,
  type Draft,
  type Tree,
} from '@/entities/planner/index.ts';
import { Dialog, FormActions } from '@/shared/ui/index.ts';

interface Props {
  tree?: Tree;
  onClose: () => void;
  onSaved: (id: string) => void;
}

export default function TreeEditor({ tree, onClose, onSaved }: Props) {
  const editor = useEditor<Draft<Tree>>(
    tree ?? { name: '', dir: 'life', skills: [] },
    {
      isReady: ({ name }) => name.trim() !== '',
      save: (value, id) => (p) =>
        saveTree(p, { ...value, id, name: value.name.trim() }),
      remove: (id) => (p) => removeTree(p, id),
      removed: `Roadmap “${tree?.name}” deleted`,
      onSaved,
      onClose,
    },
  );
  const { value, patch } = editor;

  return (
    <Dialog title={tree ? 'Roadmap' : 'New roadmap'} onClose={onClose}>
      <form onSubmit={editor.submit}>
        <label>
          Name
          <input
            autoFocus
            value={value.name}
            placeholder="For example, English"
            onChange={(event) => patch({ name: event.target.value })}
          />
        </label>
        <DirectionPicker value={value.dir} onChange={(dir) => patch({ dir })} />
        {isCourse(tree?.id) && <CourseHint />}
        <FormActions
          ready={editor.ready}
          isSaved={tree !== undefined}
          onRemove={isCourse(tree?.id) ? undefined : editor.remove}
        />
      </form>
    </Dialog>
  );
}
