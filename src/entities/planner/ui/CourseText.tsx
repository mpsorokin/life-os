import { Link } from 'react-router';
import { pathTo } from '@/shared/config/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import { courseText } from '../model/growth/course.ts';

interface Props {
  id: string; // of the goal, of a skill or of a step
  name: string;
  label?: string;
}

// The way to the text of the course in Reading, if there is one
export function CourseText({ id, name, label = 'Read' }: Props) {
  const text = courseText(id);
  return text === undefined ? null : (
    <Link
      className="add"
      to={pathTo.document(text)}
      aria-label={`${label}: ${name}`}
    >
      <Icon name="book-open" />
      {label}
    </Link>
  );
}

// In place of Delete
export const CourseHint = () => (
  <p className="muted">
    The Python course comes with the app and cannot be deleted. Settings, Python
    course hides it.
  </p>
);
