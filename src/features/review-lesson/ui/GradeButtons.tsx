import type { Grade } from '@/entities/planner/index.ts';
import './reviewLesson.css';

const GRADES: [grade: Grade, name: string][] = [
  ['yes', 'Knew it'],
  ['partly', 'Partly'],
  ['no', 'Not yet'],
];

interface Props {
  label: string; // what is marked
  value?: Grade;
  onChoose: (grade: Grade) => void;
}

// How well something was known. The user is the only judge.
export const GradeButtons = ({ label, value, onChoose }: Props) => (
  <div className="pills grades" role="group" aria-label={label}>
    {GRADES.map(([grade, name]) => (
      <button
        type="button"
        key={grade}
        aria-pressed={value === grade}
        onClick={() => onChoose(grade)}
      >
        {name}
      </button>
    ))}
  </div>
);
