// Invoices. Tracked time that went into an invoice is marked with its id,
// so it is never billed twice.
import { addDays, groupBy } from '@/shared/lib/index.ts';
import { upsert } from './planner.ts';
import { findProject } from './projects.ts';
import { amountOf, entryMinutes, hoursOf } from './time.ts';
import type { Invoice, InvoiceLine, Planner, TimeEntry } from './types.ts';

const DUE_DAYS = 14;

export const lineAmount = (line: InvoiceLine) =>
  amountOf(line.quantity, line.price);

export const invoiceTotal = (invoice: Pick<Invoice, 'lines'>) =>
  invoice.lines.reduce((sum, line) => sum + lineAmount(line), 0);

export const isOverdue = (invoice: Invoice, today: string) =>
  !invoice.paid && invoice.due !== null && invoice.due < today;

export const unbilledOf = (planner: Planner, project: string) =>
  planner.time.filter(
    (entry) =>
      entry.project === project && !entry.invoice && entryMinutes(entry) > 0,
  );

// The last number plus one. «2026-009» → «2026-010», and «2027-001» in a new year.
export function nextNumber(planner: Planner, today: string): string {
  const year = today.slice(0, 4);
  const last = planner.invoices.at(-1)?.number ?? '';
  const [, prefix = '', digits = ''] = /^(.*?)(\d+)$/.exec(last) ?? [];
  const otherYear = /^\d{4}-$/.test(prefix) && prefix !== `${year}-`;
  if (!digits || otherYear) return `${year}-001`;
  return prefix + String(Number(digits) + 1).padStart(digits.length, '0');
}

// Entries with the same note become one line.
export function linesFrom(
  entries: TimeEntry[],
  name: string,
  price: number,
): InvoiceLine[] {
  const groups = groupBy(entries, (entry) => entry.note.trim() || name);
  return [...groups].map(([title, list], i) => ({
    id: `line-${i}`, // unique inside one invoice
    title,
    quantity: hoursOf(list.reduce((sum, e) => sum + entryMinutes(e), 0)),
    unit: 'ч',
    price,
  }));
}

// What an invoice for the project would come to now
export function unbilledAmount(planner: Planner, projectId: string): number {
  const project = findProject(planner, projectId);
  if (!project?.rate) return 0;
  const entries = unbilledOf(planner, projectId);
  return invoiceTotal({
    lines: linesFrom(entries, project.name, project.rate),
  });
}

// A new invoice: from the unbilled time of a project, or an empty one.
export function createInvoice(
  planner: Planner,
  id: string,
  today: string,
  projectId: string | null,
): Planner {
  const project = findProject(planner, projectId);
  const entries = project ? unbilledOf(planner, project.id) : [];
  const last = planner.invoices.at(-1);
  const invoice: Invoice = {
    id,
    number: nextNumber(planner, today),
    date: today,
    due: addDays(today, DUE_DAYS),
    from: last?.from ?? '',
    to: project?.client ?? '',
    currency: project?.currency ?? last?.currency ?? 'RUB',
    lines:
      project && entries.length > 0
        ? linesFrom(entries, project.name, project.rate ?? 0)
        : [
            {
              id: 'line-0',
              title: project?.name ?? '',
              quantity: 1,
              unit: 'шт',
              price: 0,
            },
          ],
    note: last?.note ?? '',
    paid: false,
  };
  const billed = new Set(entries.map((entry) => entry.id));
  return {
    ...planner,
    invoices: [...planner.invoices, invoice],
    time: planner.time.map((entry) =>
      billed.has(entry.id) ? { ...entry, invoice: id } : entry,
    ),
  };
}

export const saveInvoice = (planner: Planner, invoice: Invoice): Planner => ({
  ...planner,
  invoices: upsert(planner.invoices, invoice),
});

// Time from a removed invoice can be billed again.
export const removeInvoice = (planner: Planner, id: string): Planner => ({
  ...planner,
  invoices: planner.invoices.filter((invoice) => invoice.id !== id),
  time: planner.time.map((entry) =>
    entry.invoice === id ? { ...entry, invoice: undefined } : entry,
  ),
});
