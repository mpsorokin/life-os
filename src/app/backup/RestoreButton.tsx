import { useRef, useState } from 'react';
import { readBackup, type Backup } from './backup.ts';
import RestoreDialog from './RestoreDialog.tsx';

interface Props {
  className?: string;
  hasPlanner: boolean; // there is something readable to compare with
  onDone: () => void;
}

// Chooses a file, checks it and shows what it would change.
export default function RestoreButton(props: Props) {
  const { className = 'btn soft', hasPlanner, onDone } = props;
  const file = useRef<HTMLInputElement>(null);
  const [backup, setBackup] = useState<Backup | null>(null);
  const [error, setError] = useState('');

  const choose = async (picked: File | undefined) => {
    if (!picked) return;
    setError('');
    try {
      setBackup(readBackup(await picked.text()));
    } catch (reason) {
      setError(
        `${picked.name}: ${reason instanceof Error ? reason.message : 'it does not open.'} Nothing has changed.`,
      );
    }
  };

  return (
    <>
      <button
        type="button"
        className={className}
        onClick={(event) => {
          event.currentTarget.focus(); // Safari: the dialog returns the focus here
          file.current?.click();
        }}
      >
        Restore from a file
      </button>
      <input
        ref={file}
        type="file"
        accept=".json,application/json"
        aria-label="Backup file"
        hidden
        onChange={(event) => {
          void choose(event.target.files?.[0]);
          event.target.value = ''; // the same file can be chosen again
        }}
      />
      {error && <p role="alert">{error}</p>}
      {backup && (
        <RestoreDialog
          backup={backup}
          hasPlanner={hasPlanner}
          onClose={() => setBackup(null)}
          onDone={onDone}
        />
      )}
    </>
  );
}
