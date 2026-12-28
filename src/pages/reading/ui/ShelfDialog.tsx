import { useState } from 'react';
import {
  hasRules,
  readingStore,
  updateAppearance,
  type Rules,
  type Shelf,
} from '@/entities/reading/index.ts';
import { uid } from '@/shared/lib/index.ts';
import { Dialog, showToast } from '@/shared/ui/index.ts';
import { inWords } from '../model/labels.ts';
import type { Options } from '../model/options.ts';
import { RuleFields } from './RuleFields.tsx';

// A new shelf, or the name and the rules of one that is there
export function ShelfDialog({
  shelf,
  start,
  options,
  count,
  onSaved,
  onDeleted,
  onClose,
}: {
  shelf?: Shelf;
  start: Rules;
  options: Options;
  count: (rules: Rules) => number;
  onSaved: (shelf: Shelf) => void;
  onDeleted: () => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(shelf?.name ?? '');
  const [rules, setRules] = useState(start);
  const isReady = !!name.trim() && hasRules(rules);
  const save = () => {
    if (!isReady) return;
    const next = { id: shelf?.id ?? uid(), name: name.trim(), rules };
    const { shelves } = readingStore.get();
    updateAppearance({
      shelves: shelves.some(({ id }) => id === next.id)
        ? shelves.map((old) => (old.id === next.id ? next : old))
        : [...shelves, next],
    });
    onSaved(next);
  };
  const remove = () => {
    if (!shelf) return;
    const { shelves } = readingStore.get();
    const at = shelves.findIndex(({ id }) => id === shelf.id);
    const old = shelves[at];
    if (old) {
      updateAppearance({ shelves: shelves.filter((other) => other !== old) });
      showToast(`“${old.name}” is deleted, its texts stay`, () => {
        const now = readingStore.get().shelves;
        updateAppearance({
          shelves: [...now.slice(0, at), old, ...now.slice(at)],
        });
      });
    }
    onDeleted();
  };
  return (
    <Dialog title={shelf ? 'Edit shelf' : 'New shelf'} onClose={onClose}>
      <form
        className="library-sheet"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <label>
          Name
          <input
            data-autofocus
            required
            maxLength={60}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <RuleFields rules={rules} options={options} onChange={setRules} />
        <div className="form-actions library-sheet-end">
          <p role="status">
            {hasRules(rules)
              ? `${inWords(count(rules))} now, new ones that fit are added by themselves`
              : 'Choose at least one rule'}
          </p>
          <button className="btn" disabled={!isReady}>
            {shelf ? 'Save' : 'Create shelf'}
          </button>
          {shelf && (
            <button type="button" className="btn soft" onClick={remove}>
              Delete shelf
            </button>
          )}
        </div>
      </form>
    </Dialog>
  );
}
