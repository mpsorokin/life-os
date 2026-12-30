import { Link } from 'react-router';
import { pathTo } from '@/shared/config/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import { COURSE_LESSONS, courseText } from '../model/growth/course.ts';

interface Props {
  id: string; // of the goal, of a skill or of a step
  name: string;
  label?: string;
  available?: ReadonlySet<string>; // keep a disabled control for missing catalog entries
}

// The way to the text of the course in Reading, if there is one
export function CourseText({ id, name, label = 'Read', available }: Props) {
  const text = courseText(id);
  if (available && (!text || !available.has(text)))
    return (
      <button
        type="button"
        className="add course-read"
        disabled
        aria-label={`${label}: ${name}`}
        title="No reading material available"
      >
        <Icon name="book-open" />
        {label}
      </button>
    );
  return text === undefined ? null : (
    <Link
      className="add course-read"
      to={pathTo.document(text)}
      aria-label={`${label}: ${name}`}
    >
      <Icon name="book-open" />
      {label}
    </Link>
  );
}

// A step can have its own lesson, or share the reading of its module.
export function CourseStepText({
  step,
  skill,
  name,
}: {
  step: string;
  skill: string;
  name: string;
}) {
  if (courseText(step))
    return <CourseText id={step} name={name} label="Read lesson" />;
  const isLesson = COURSE_LESSONS.some(({ id }) => id === step);
  return (
    <CourseText
      id={skill}
      name={name}
      label={isLesson ? 'Read module' : 'Read'}
    />
  );
}

// In place of Delete
export const CourseHint = () => (
  <p className="muted">
    The Python course comes with the app and cannot be deleted. Settings, Python
    course hides it.
  </p>
);
