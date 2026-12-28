// Invoices. Tracked time that went into an invoice is marked with its id,
// so it is never billed twice.
import { addDays, groupBy, upsert } from '@/shared/lib/index.ts';
import { DEFAULT_CURRENCY, findProject } from './projects.ts';
import {
  amountFor,
  amountOf,
  entryMinutes,
  hoursLabel,
  hoursOf,
  sumMinutes,
} from './time.ts';
import type { Invoice, InvoiceLine, Planner, TimeEntry } from '../types.ts';

const DUE_DAYS = 14;

// The tracked time of a line. Null: its quantity stands for itself.
const minutesOf = ({ minutes, quantity, unit }: InvoiceLine) =>
  minutes !== undefined && unit === 'h' && hoursOf(minutes) === quantity
    ? minutes
    : null;

// “10 min”, “1.5 h”, “2 pcs”
export function quantityLabel(line: InvoiceLine): string {
  const minutes = minutesOf(line);
  return minutes === null
    ? `${line.quantity.toLocaleString('en')} ${line.unit}`
    : hoursLabel(minutes);
}

// The amount of each line. Time at one price is rounded together and not line by line:
// the total does not depend on how the work was named, and the lines add up to it.
export function lineAmounts(lines: InvoiceLine[]): number[] {
  const before = new Map<number, number>(); // price → minutes in the lines above
  return lines.map((line) => {
    const minutes = minutesOf(line);
    if (minutes === null) return amountOf(line.quantity, line.price);
    const from = before.get(line.price) ?? 0;
    before.set(line.price, from + minutes);
    return amountFor(from + minutes, line.price) - amountFor(from, line.price);
  });
}

export const invoiceTotal = ({ lines }: Pick<Invoice, 'lines'>) =>
  lineAmounts(lines).reduce((sum, amount) => sum + amount, 0);

export const isOverdue = (invoice: Invoice, today: string) =>
  !invoice.paid && invoice.due !== null && invoice.due < today;

export const unbilledOf = (planner: Planner, project: string) =>
  planner.time.filter(
    (entry) =>
      entry.project === project && !entry.invoice && entryMinutes(entry) > 0,
  );

const numberTaken = (invoices: Invoice[], number: string) =>
  invoices.some((invoice) => invoice.number.trim() === number.trim());

// Whether another invoice has the same number
export const isNumberTaken = (planner: Planner, { id, number }: Invoice) =>
  number.trim() !== '' &&
  numberTaken(
    planner.invoices.filter((invoice) => invoice.id !== id),
    number,
  );

const plusOne = (prefix: string, digits: string) =>
  prefix + String(Number(digits) + 1).padStart(digits.length, '0');

// The last number plus one, or the next that is free. “2026-009” → “2026-010”, and
// “2027-001” in a new year.
export function nextNumber(planner: Planner, today: string): string {
  const year = today.slice(0, 4);
  const parts = (number: string) => {
    const [, prefix = '', digits = ''] = /^(.*?)(\d+)$/.exec(number) ?? [];
    return [prefix, digits] as const;
  };
  const [prefix, digits] = parts(planner.invoices.at(-1)?.number.trim() ?? '');
  const otherYear = /^\d{4}-$/.test(prefix) && prefix !== `${year}-`;
  let number = !digits || otherYear ? `${year}-001` : plusOne(prefix, digits);
  while (numberTaken(planner.invoices, number))
    number = plusOne(...parts(number));
  return number;
}

const titleOf = (entry: TimeEntry, name: string) => entry.note.trim() || name;

// Entries with the same note become one line.
export function linesFrom(
  entries: TimeEntry[],
  name: string,
  price: number,
): InvoiceLine[] {
  const groups = groupBy(entries, (entry) => titleOf(entry, name));
  return [...groups].map(([title, list], i) => {
    const minutes = sumMinutes(list);
    return {
      id: `line-${i}`, // unique inside one invoice
      title,
      quantity: hoursOf(minutes),
      unit: 'h',
      price,
      minutes,
    };
  });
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

// A new invoice: from the unbilled time of a project, all of it or the `chosen` entries,
// or an empty one without a project. With nothing to bill the plan stays as it is.
export function createInvoice(
  planner: Planner,
  id: string,
  today: string,
  projectId: string | null,
  chosen?: string[],
): Planner {
  const project = findProject(planner, projectId);
  const entries = project
    ? unbilledOf(planner, project.id).filter(
        (entry) => !chosen || chosen.includes(entry.id),
      )
    : [];
  if (projectId !== null && entries.length === 0) return planner;
  const last = planner.invoices.at(-1);
  const lines: InvoiceLine[] = project
    ? linesFrom(entries, project.name, project.rate ?? 0)
    : [{ id: 'line-0', title: '', quantity: 1, unit: 'pcs', price: 0 }];
  const invoice: Invoice = {
    id,
    number: nextNumber(planner, today),
    date: today,
    due: addDays(today, DUE_DAYS),
    from: last?.from ?? '',
    to: project?.client ?? '',
    currency: project?.currency ?? last?.currency ?? DEFAULT_CURRENCY,
    lines,
    note: last?.note ?? '',
    paid: false,
  };
  const lineOf = new Map(
    entries.map((entry) => {
      const title = titleOf(entry, project?.name ?? '');
      return [entry.id, lines.find((line) => line.title === title)?.id];
    }),
  );
  return {
    ...planner,
    invoices: [...planner.invoices, invoice],
    time: planner.time.map((entry) =>
      lineOf.has(entry.id)
        ? { ...entry, invoice: id, line: lineOf.get(entry.id) }
        : entry,
    ),
  };
}

export const saveInvoice = (planner: Planner, invoice: Invoice): Planner => ({
  ...planner,
  invoices: upsert(planner.invoices, invoice),
});

// The time that a line was made of
export const entriesOfLine = (planner: Planner, id: string, line: string) =>
  planner.time.filter((entry) => entry.invoice === id && entry.line === line);

// Whether the invoice has time that no line of it is known for: it is an older one.
export const hasLooseTime = (planner: Planner, id: string) =>
  planner.time.some((entry) => entry.invoice === id && !entry.line);

const freed = (entry: TimeEntry): TimeEntry => ({
  ...entry,
  invoice: undefined,
  line: undefined,
});

// `free`: the time of the line can be billed again, or else it stays with the invoice.
export const removeLine = (
  planner: Planner,
  id: string,
  line: string,
  free: boolean,
): Planner => ({
  ...planner,
  invoices: planner.invoices.map((invoice) =>
    invoice.id === id
      ? { ...invoice, lines: invoice.lines.filter((one) => one.id !== line) }
      : invoice,
  ),
  time: planner.time.map((entry) =>
    free && entry.invoice === id && entry.line === line ? freed(entry) : entry,
  ),
});

// Time from a removed invoice can be billed again.
export const removeInvoice = (planner: Planner, id: string): Planner => ({
  ...planner,
  invoices: planner.invoices.filter((invoice) => invoice.id !== id),
  time: planner.time.map((entry) =>
    entry.invoice === id ? freed(entry) : entry,
  ),
});
