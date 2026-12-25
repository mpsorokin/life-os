// Reading the files and storing what was chosen. Nothing of a file is kept or sent.
import {
  changeOrNothing,
  currentPlanner,
  importGym,
  importLabel,
  plannerError,
  readGymFile,
  takeBackImport,
  type GymChoices,
  type GymFile,
  type GymImport,
  type GymPreview,
  type Planner,
} from '@/entities/planner/index.ts';
import { uid } from '@/shared/lib/index.ts';
import { showToast } from '@/shared/ui/index.ts';

const NOT_STORED =
  'This browser did not store it: there is no room, or it does not let the planner store data. Nothing has changed.';

export const readFiles = (files: File[], today: string): Promise<GymFile[]> =>
  Promise.all(
    files.map(async (file) => {
      try {
        return readGymFile(file.name, await file.text(), today);
      } catch {
        const errors = ['The file does not open.'];
        return { name: file.name, workouts: [], weights: [], gaps: [], errors };
      }
    }),
  );

export const labelOf = ({ workouts, weights }: GymImport) =>
  importLabel(workouts.length, Object.keys(weights).length);

// '' is done, null: the plan has changed meanwhile, so the dialog shows it anew.
// Anything else is an error for the user.
type Answer = Promise<string | null>;

async function store(before: Planner, after: Planner): Answer {
  const outcome = await changeOrNothing(before, after);
  if (outcome === 'changed') return null;
  return outcome === 'stored' ? '' : NOT_STORED;
}

export async function takeBack(
  planner: Planner,
  batch: GymImport,
  also?: string[],
): Answer {
  const answer = await store(planner, takeBackImport(planner, batch.id, also));
  if (answer === '') showToast(`Taken back: ${labelOf(batch)}`);
  return answer;
}

export async function addGym(
  planner: Planner,
  preview: GymPreview,
  choices: GymChoices,
): Answer {
  const id = uid();
  const after = importGym(planner, preview, choices, { id, at: Date.now() });
  const batch = after.imports.find((other) => other.id === id);
  const wrong = plannerError(after);
  if (!batch || wrong)
    return `This cannot be imported. ${wrong ?? 'There is nothing to add'}.`;
  const answer = await store(planner, after);
  if (answer === '')
    showToast(`Imported: ${labelOf(batch)}`, () => {
      void takeBack(currentPlanner(), batch).then((undone) => {
        if (undone !== '')
          showToast(undone ?? 'The plan has changed. Try it from the settings');
      });
    });
  return answer;
}
