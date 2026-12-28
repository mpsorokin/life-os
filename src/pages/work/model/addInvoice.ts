import {
  changeOrNothing,
  changePlanner,
  createInvoice,
  currentPlanner,
  type Planner,
} from '@/entities/planner/index.ts';
import { uid } from '@/shared/lib/index.ts';

// Creates an empty invoice and returns its id to open it.
export function addInvoice(today: string): string {
  const id = uid();
  changePlanner((planner) => createInvoice(planner, id, today, null));
  return id;
}

type Answer = { id: string } | { error: string };

// Bills the chosen time as it was shown, or not at all: another tab may have billed it
// or taken the number meanwhile.
export async function billTime(
  shown: Planner,
  today: string,
  project: string,
  chosen: string[],
): Promise<Answer> {
  const id = uid();
  const after = createInvoice(shown, id, today, project, chosen);
  const outcome =
    currentPlanner() === shown && after !== shown
      ? await changeOrNothing(shown, after)
      : 'changed';
  if (outcome === 'stored') return { id };
  return {
    error:
      outcome === 'changed'
        ? 'The plan has changed meanwhile, and no invoice was created. Check the numbers and try again.'
        : 'This browser did not store the invoice. Nothing has changed.',
  };
}
