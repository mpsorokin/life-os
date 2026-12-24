import { changePlanner, createInvoice } from '@/entities/planner/index.ts';
import { uid } from '@/shared/lib/index.ts';

// Creates an invoice and returns its id to open it.
export function addInvoice(today: string, project: string | null): string {
  const id = uid();
  changePlanner((planner) => createInvoice(planner, id, today, project));
  return id;
}
