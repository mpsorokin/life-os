import {
  changeWithUndo,
  reviewLesson,
  type DueReview,
} from '@/entities/planner/index.ts';
import { counted, daysBetween } from '@/shared/lib/index.ts';
import { GradeButtons } from './GradeButtons.tsx';

interface Props {
  reviews: DueReview[];
  today: string;
}

const lateLabel = (days: number) =>
  days > 0 ? `, ${counted(days, 'day')} late` : '';

// Lessons to repeat today. A mark puts off the next time.
export const ReviewList = ({ reviews, today }: Props) => (
  <ul className="review-lessons">
    {reviews.map(({ lesson, day, isCovered }) => (
      <li key={lesson.id}>
        <div>
          <b className="row-title">{lesson.title}</b>
          <span className="row-note">
            {lesson.level === 'advanced' ? 'Advanced' : 'Intermediate'}
            {lateLabel(daysBetween(day, today))}
            {isCovered &&
              '. The advanced lesson planned for today counts as this one'}
          </span>
        </div>
        <GradeButtons
          label={`How well I remember: ${lesson.title}`}
          onChoose={(grade) =>
            changeWithUndo(
              (p) => reviewLesson(p, lesson.id, today, grade),
              `${lesson.title}: repeated`,
            )
          }
        />
      </li>
    ))}
  </ul>
);
