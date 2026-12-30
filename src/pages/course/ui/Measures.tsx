import { courseMeasures, type Planner } from '@/entities/planner/index.ts';
import { ShareBar } from '@/shared/ui/index.ts';
import { percent } from '../model/percent.ts';

// Four numbers, each with what it is counted from
export default function Measures({ planner }: { planner: Planner }) {
  const { knowledge, implementation, retention, interview } =
    courseMeasures(planner);
  const measures: [name: string, value: number | null, about: string][] = [
    ['Knowledge', knowledge, 'Theory done, of all 60 lessons'],
    ['Implementation', implementation, 'Practice done, of all 60 lessons'],
    [
      'Retention',
      retention,
      retention === null
        ? 'Appears after the first repeat'
        : 'How well the repeats went',
    ],
    [
      'Interview readiness',
      interview,
      interview === null
        ? 'Appears after the first interview'
        : 'The last finished interview',
    ],
  ];
  return (
    <ul className="course-measures" aria-label="Measures">
      {measures.map(([name, value, about]) => (
        <li key={name} className="card">
          <h2>{name}</h2>
          <b>{percent(value)}</b>
          <ShareBar share={value ?? 0} />
          <span className="row-note">{about}</span>
        </li>
      ))}
    </ul>
  );
}
