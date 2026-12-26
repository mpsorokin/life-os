import { useRef, useState } from 'react';
import {
  readFoodFile,
  type FoodFile,
  type Planner,
} from '@/entities/planner/index.ts';
import FoodImportDialog from './FoodImportDialog.tsx';

interface Props {
  planner: Planner;
  onDone: () => void;
}

async function readFile(file: File): Promise<FoodFile> {
  try {
    return readFoodFile(file.name, await file.text());
  } catch {
    const errors = ['The file does not open.'];
    return { name: file.name, products: [], meals: [], errors };
  }
}

// Products and meals are the user's own, so they may stand beside the example.
export default function FoodImportGroup({ planner, onDone }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<FoodFile | null>(null);
  return (
    <div className="settings-group">
      <h4>Products and meals</h4>
      <p className="muted">
        A JSON file with labels and recipes is added to Nutrition. You see
        everything before it is added, and the file goes nowhere.
      </p>
      <button
        type="button"
        className="btn soft"
        onClick={(event) => {
          event.currentTarget.focus(); // Safari: the dialog returns the focus here
          input.current?.click();
        }}
      >
        Import products and meals
      </button>
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        aria-label="File with products and meals"
        hidden
        onChange={(event) => {
          const picked = event.target.files?.[0];
          event.target.value = ''; // the same file can be chosen again
          if (picked) void readFile(picked).then(setFile);
        }}
      />
      {file && (
        <FoodImportDialog
          planner={planner}
          file={file}
          onClose={() => setFile(null)}
          onDone={onDone}
        />
      )}
    </div>
  );
}
