import { Link } from 'react-router';
import {
  dueReviews,
  isCourse,
  lessonsOf,
  nextLesson,
  stepItem,
} from '@/entities/planner/index.ts';
import { PlanButtons } from '@/features/edit-task/index.ts';
import { ReviewList } from '@/features/review-lesson/index.ts';
import { PATHS } from '@/shared/config/index.ts';
import { counted } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import type { CardProps } from './props.ts';

const MOST = 3; // repeats on the card, the rest are on the page of the course

// The Python course: what to repeat today and the next lesson
export default function Course({ planner, today }: CardProps) {
  // Hidden in the settings
  if (!planner.goals.some(({ id }) => isCourse(id)))
    return (
      <section className="card" aria-label="Python course">
        <h2>Python course</h2>
        <p className="muted">
          The course is hidden. Settings, Python course shows it again.
        </p>
      </section>
    );
  const due = dueReviews(planner, today);
  const next = nextLesson(planner);
  const item =
    next &&
    stepItem(planner, { kind: 'skill', owner: next.skill, step: next.id });
  const isAllDone = lessonsOf(planner).every(({ step }) => step.done);
  return (
    <section className="card" aria-label="Python course">
      <div className="card-top">
        <h2>Python course</h2>
        {due.length > 0 && <span>{counted(due.length, 'repeat')}</span>}
      </div>
      <ReviewList reviews={due.slice(0, MOST)} today={today} />
      {next && item ? (
        <>
          <p className="next-up">
            <span className="row-note">
              Next lesson,{' '}
              {next.level === 'advanced' ? 'advanced' : 'intermediate'}
            </span>
            <span className="row-title">{next.title}</span>
          </p>
          <PlanButtons planner={planner} item={item} today={today} />
        </>
      ) : (
        <p className="muted">
          {isAllDone
            ? 'Every lesson is done.'
            : 'The interview is next: it opens the advanced level.'}
        </p>
      )}
      <Link className="add" to={PATHS.course}>
        <Icon name="arrow-right" />
        Open the course
      </Link>
    </section>
  );
}
