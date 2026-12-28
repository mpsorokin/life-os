import { lengthLabel, money, type reportOf } from '@/entities/planner/index.ts';
import { color, ShareBar } from '@/shared/ui/index.ts';

interface Props {
  report: ReturnType<typeof reportOf>;
  total: number; // minutes of the whole period
  nameOf: (project: string | null) => string;
  colorOf: (project: string | null) => string;
}

// How the time of the period is shared between the projects
export default function ProjectReport(props: Props) {
  const { report, total, nameOf, colorOf } = props;
  return (
    <section className="card time-report" aria-label="By project">
      <h2>By project</h2>
      <ul>
        {report.map((row) => (
          <li
            key={row.project}
            className="tinted"
            style={color(colorOf(row.project))}
          >
            <b>{nameOf(row.project)}</b>
            <span>{lengthLabel(row.minutes)}</span>
            <ShareBar share={total ? row.minutes / total : 0} />
            {row.amount !== null && (
              <small>{money(row.amount, row.currency)}</small>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
