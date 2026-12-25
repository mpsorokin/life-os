import { storedValue } from '@/shared/lib/index.ts';

// The tasks for the week are folded away in the card of tasks.
export const weekFolded = storedValue('weekFolded', (raw) => raw === true);
