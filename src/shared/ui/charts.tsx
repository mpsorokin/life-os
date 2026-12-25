import { useState, type CSSProperties, type ReactNode } from 'react';
import { color, shareStyle } from './color.ts';
import './charts.css';

/* The same numbers as a table */

interface TableProps {
  label: string;
  head: string[];
  rows: (string | number)[][]; // the first cell is the name of the row
}

export function DataTable({ label, head, rows }: TableProps) {
  return (
    <div className="data-table" role="region" aria-label={label} tabIndex={0}>
      <table>
        <thead>
          <tr>
            {head.map((name) => (
              <th scope="col" key={name}>
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, ...cells]) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              {cells.map((cell, i) => (
                // Cells differ only by their column
                <td key={i}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const AsTable = (props: TableProps) => (
  <details className="as-table">
    <summary>Show as a table</summary>
    <DataTable {...props} />
  </details>
);

export const Legend = ({ names }: { names: [plan: string, fact: string] }) => (
  <p className="legend">
    <i data-plan="" />
    {names[0]}
    <i />
    {names[1]}
  </p>
);

/* Columns */

export interface Column {
  id?: string; // needed if two of them have one title
  name: string; // under the column
  title: string;
  value: number;
  plan?: number; // a pale column behind
  text: string; // “2 of 5”
}

interface ColumnsProps {
  label: string;
  columns: Column[];
  scale: (most: number) => string; // the number at the top line
  children?: ReactNode; // the legend
}

const MOST_NAMES = 5; // more do not fit a phone, unless they are few and short

// The column under the pointer is read out above the chart. On a phone, and with
// a keyboard, the table below gives the same numbers.
export function Columns({ label, columns, scale, children }: ColumnsProps) {
  const [at, setAt] = useState<number | null>(null);
  const most = Math.max(
    0,
    ...columns.map(({ value, plan = 0 }) => Math.max(value, plan)),
  );
  const step = columns.length > 7 ? Math.ceil(columns.length / MOST_NAMES) : 1;
  const pointed = at === null ? undefined : columns[at];
  const height = (value: number) => shareStyle(most > 0 ? value / most : 0);
  return (
    <div className="columns">
      <div className="columns-top">
        {pointed ? (
          <p>
            <b>{pointed.text}</b> {pointed.title}
          </p>
        ) : (
          children
        )}
      </div>
      <div
        className="columns-plot"
        role="img"
        aria-label={label}
        onPointerLeave={() => setAt(null)}
      >
        <span className="columns-most">{scale(most)}</span>
        {columns.map(({ id, title, name, value, plan }, i) => (
          <div
            key={id ?? title}
            data-at={i === at || undefined}
            onPointerEnter={() => setAt(i)}
            onPointerDown={() => setAt(i)}
          >
            {plan !== undefined && <i data-plan="" style={height(plan)} />}
            <i style={height(value)} />
            {i % step === 0 && <small>{name}</small>}
          </div>
        ))}
      </div>
    </div>
  );
}

/* Horizontal bars */

export interface Bar {
  id: string;
  name: string;
  color?: string;
  value: number;
  text: string;
  plan?: number;
  planText?: string;
  note?: string;
}

export function Bars({ label, bars }: { label: string; bars: Bar[] }) {
  const most = Math.max(
    0,
    ...bars.map(({ value, plan = 0 }) => Math.max(value, plan)),
  );
  const length = (value: number) =>
    ({ '--share': most > 0 ? value / most : 0 }) as CSSProperties;
  return (
    <ul className="bars" aria-label={label}>
      {bars.map((bar) => (
        <li
          key={bar.id}
          className="tinted"
          style={color(bar.color ?? 'var(--accent)')}
        >
          <b>{bar.name}</b>
          {bar.plan !== undefined && (
            <span>
              <i data-plan="" style={length(bar.plan)} />
              {bar.planText}
            </span>
          )}
          <span>
            <i style={length(bar.value)} />
            {bar.text}
          </span>
          {bar.note && <small>{bar.note}</small>}
        </li>
      ))}
    </ul>
  );
}
