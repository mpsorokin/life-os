export type Cell = string | number | null;

// A spreadsheet takes a text that starts like this for a formula.
const FORMULA = /^(\s*[=+\-@]|[\t\r])/;

function cellText(cell: Cell): string {
  if (typeof cell !== 'string') return cell === null ? '' : String(cell);
  const safe = FORMULA.test(cell) ? `'${cell}` : cell;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

// The mark at the start tells Excel that the file is in UTF-8.
export const toCsv = (rows: Cell[][]) =>
  `\uFEFF${rows.map((row) => row.map(cellText).join(',')).join('\r\n')}\r\n`;
