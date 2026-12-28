import {
  useState,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { color, shareStyle } from './color.ts';
import { Fold } from './Fold.tsx';
import './charts.css';
import './fold.css';

/* The same numbers as a table */

interface TableProps {
  label: string;
  head: string[];
  rows: [name: string | number, ...cells: ReactNode[]][]; // each has its own name
}

export function DataTable({ label, head, rows }: TableProps) {
  return (
    <div className="data-table" role="region" aria-label={label} tabIndex={0}>
      <table className="number-table">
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
  <Fold title="Show as a table">{() => <DataTable {...props} />}</Fold>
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
  value: number | null; // null: nothing is known, a dash in place of the column
  plan?: number; // a pale column behind
  text: string; // “2 of 5”
  mark?: string; // a short number over the column
  isCurrent?: boolean;
  isOff?: boolean; // cannot be opened
}

interface ColumnsProps {
  label: string;
  columns: Column[];
  scale?: (most: number) => string; // the number at the top line, unless there are marks
  allNames?: boolean; // short ones: where they do not fit in a row they stand upright
  onOpen?: (column: Column) => void; // the columns are buttons
  children?: ReactNode; // the legend
}

const MOST_NAMES = 5; // more do not fit a phone, unless they are few and short

// The column under the pointer is read out above the chart. On a phone, and with
// a keyboard, the table below gives the same numbers. Columns that open something are
// buttons with their numbers in the name.
export function Columns(props: ColumnsProps) {
  const { label, columns, scale, allNames, onOpen, children } = props;
  const [at, setAt] = useState<number | null>(null);
  const most = Math.max(
    0,
    ...columns.map(({ value, plan = 0 }) => Math.max(value ?? 0, plan)),
  );
  const step =
    columns.length > 7 && !allNames
      ? Math.ceil(columns.length / MOST_NAMES)
      : 1;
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
        data-all={allNames || undefined}
        role={onOpen ? 'group' : 'img'}
        aria-label={label}
        onPointerLeave={() => setAt(null)}
      >
        {scale && <span className="columns-most">{scale(most)}</span>}
        {columns.map((column, i) => {
          const { id, title, name, value, plan, mark } = column;
          const shared = {
            'data-at': i === at || undefined,
            onPointerEnter: () => setAt(i),
            onPointerDown: () => setAt(i),
          };
          const content = (
            <>
              {plan !== undefined && <i data-plan="" style={height(plan)} />}
              {value === null ? <u>–</u> : <i style={height(value)} />}
              {mark && (
                <b style={height(Math.max(value ?? 0, plan ?? 0))}>{mark}</b>
              )}
              {i % step === 0 && <small>{name}</small>}
            </>
          );
          return onOpen ? (
            <button
              type="button"
              key={id ?? title}
              {...shared}
              aria-label={`${title}: ${column.text}`}
              aria-current={column.isCurrent || undefined}
              disabled={column.isOff}
              onClick={() => onOpen(column)}
            >
              {content}
            </button>
          ) : (
            <div key={id ?? title} {...shared}>
              {content}
            </div>
          );
        })}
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

/* A line with dots */

export interface LinePoint {
  id: string;
  name: string; // of the first and the last one, under the chart
  line: number | null; // null: a gap
  dot?: number;
  text: ReactNode; // read out above the chart
}

interface LineProps {
  label: string;
  points: LinePoint[];
  margin: number; // above and below, so equal values have a height too
  scale: (value: number) => string;
  children: ReactNode; // the legend
}

const MANY = 60; // more dots than this are drawn small and under the line

export function LineChart(props: LineProps) {
  const { points, margin, scale } = props;
  const [at, setAt] = useState<number | null>(null);
  const all = points.flatMap(({ line, dot }) =>
    [line, dot].filter((value) => typeof value === 'number'),
  );
  const [least, most] = [Math.min(...all), Math.max(...all)];
  const [low, high] = [least - margin, most + margin];
  const x = (i: number) =>
    points.length > 1 ? (i / (points.length - 1)) * 100 : 50;
  const y = (value: number) => ((high - value) / (high - low)) * 100;
  const path = points
    .map(({ line }, i) =>
      line === null
        ? ''
        : `${typeof points[i - 1]?.line === 'number' ? 'L' : 'M'}${x(i)} ${y(line)}`,
    )
    .join('');
  const isMany = points.length > MANY;
  // All in one shape: a line of no length with round ends is a dot, and years of days
  // do not make thousands of elements.
  const dots = points
    .map(({ dot }, i) => (dot === undefined ? '' : `M${x(i)} ${y(dot)}h.001`))
    .join('');
  const follow = (event: PointerEvent<HTMLDivElement>) => {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const share = Math.min(Math.max((event.clientX - left) / width, 0), 1);
    setAt(Math.round(share * (points.length - 1)));
  };
  const pointed = at === null ? undefined : points[at];
  return (
    <div className="line-chart">
      <div className="columns-top">
        {pointed ? <p>{pointed.text}</p> : props.children}
      </div>
      <div
        className="line-plot"
        data-many={isMany || undefined}
        data-single={points.length === 1 || undefined}
        role="img"
        aria-label={`${props.label}, from ${scale(least)} to ${scale(most)}`}
        onPointerMove={follow}
        onPointerDown={follow}
        onPointerLeave={() => setAt(null)}
      >
        <span className="columns-most">{scale(high)}</span>
        <span className="columns-most line-low">{scale(low)}</span>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          {isMany && <path data-dots="" d={dots} />}
          <path data-line="" d={path} />
          {!isMany && (
            <>
              <path data-ring="" d={dots} />
              <path data-dots="" d={dots} />
            </>
          )}
        </svg>
        {pointed && at !== null && <u style={{ left: `${x(at)}%` }} />}
      </div>
      <p className="line-ends">
        <span>{points[0]?.name}</span>
        <span>{points.at(-1)?.name}</span>
      </p>
    </div>
  );
}
