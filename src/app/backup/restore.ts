// Replacing everything with a copy. The new and the old state are first written to
// the database and read back, then the stored values are switched. A mark says that
// the switch has begun: if the tab is closed in the middle, the next start ends it.
import {
  PLANNER_KEY,
  readHistory,
  type PlanChange,
} from '@/entities/planner/index.ts';
import {
  inDatabase,
  readAll,
  replaceAll,
  storedValue,
  without,
  type Snapshot,
} from '@/shared/lib/index.ts';
import { valuesOf, type Backup } from './backup.ts';

interface Copy {
  at: number; // when it was put aside
  values: Snapshot;
  history: PlanChange[];
}
type CopyName = 'next' | 'previous';

const markStore = storedValue('restoring', (raw) => raw === true);
const NO_ROOM =
  'There is not enough room in this browser. Nothing has changed.';
const NO_COPY =
  'This browser did not let the planner put a copy aside. Nothing has changed.';

const readCopy = (name: CopyName) =>
  inDatabase<Copy | undefined>('readonly', (use) => use('copies').get(name));

// Puts the prepared copy in place. Done twice, it gives the same.
async function switchTo(next: Copy, back: Snapshot): Promise<void> {
  const old = without(back, markStore.key);
  try {
    if (!markStore.set(true)) throw new Error('No room for the mark');
    replaceAll({ ...next.values, [markStore.key]: 'true' });
    await inDatabase('readwrite', (use) => {
      use('history').clear();
      for (const change of next.history) use('history').add(change);
      use('copies').delete('next');
      return undefined;
    });
    replaceAll(next.values);
  } catch (error) {
    try {
      replaceAll(old);
    } catch {
      markStore.set(false); // the switch has already put them back
    }
    throw new Error(NO_ROOM, { cause: error });
  }
}

async function replaceWith(
  values: Snapshot,
  history: PlanChange[],
): Promise<void> {
  const at = Date.now();
  const next: Copy = { at, values: without(values, markStore.key), history };
  const now = readAll();
  try {
    const previous: Copy = { at, values: now, history: await readHistory() };
    await inDatabase('readwrite', (use) => {
      use('copies').put(next, 'next');
      use('copies').put(previous, 'previous');
      return undefined;
    });
    const written = await readCopy('next');
    if (JSON.stringify(written) !== JSON.stringify(next))
      throw new Error('The copy differs');
  } catch (error) {
    throw new Error(NO_COPY, { cause: error });
  }
  await switchTo(next, now);
}

export const restoreBackup = (backup: Backup) =>
  replaceWith(valuesOf(backup), backup.history);

// When the state before the last restore was put aside, or null
export const previousSince = () =>
  readCopy('previous').then(
    (copy) => copy?.at ?? null,
    () => null,
  );

// Swaps the two states, so this can be taken back in the same way.
export async function bringBackPrevious(): Promise<void> {
  const copy = await readCopy('previous').catch(() => undefined);
  if (!copy) throw new Error('The previous state is no longer there.');
  await replaceWith(copy.values, copy.history);
}

// Ends a restore that was cut short. Called before the first screen.
export async function finishRestore(): Promise<void> {
  if (!markStore.get()) return;
  try {
    const next = await readCopy('next');
    const previous = await readCopy('previous');
    if (next) await switchTo(next, previous?.values ?? readAll());
    else markStore.set(false); // all was done but the mark
  } catch {
    // The old values are back in place.
  }
}

// Forgets the plan that cannot be read. The settings stay.
export function startOver(): void {
  replaceAll(without(readAll(), PLANNER_KEY));
}

// Everything of the app on this device: values, history, copies. False: the
// database did not open, so what may be in it stays.
export async function deleteEverything(): Promise<boolean> {
  replaceAll({});
  return inDatabase('readwrite', (use) => {
    use('history').clear();
    use('copies').clear();
    use('library').clear();
    return undefined;
  }).then(
    () => true,
    () => false,
  );
}
