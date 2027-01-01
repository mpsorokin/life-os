import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import {
  CourseStepText,
  CourseText,
  courseMinutes,
  courseStore,
  dueReviews,
  nextLesson,
  reviewsOf,
  usePlanner,
  type LessonState,
} from '@/entities/planner/index.ts';
import { ReviewList } from '@/features/review-lesson/index.ts';
import { PATHS } from '@/shared/config/index.ts';
import { shortDate, useStoredValue, useToday } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import { GoalsHead } from '@/widgets/section-tabs/index.ts';
import InterviewCard from './InterviewCard.tsx';
import InterviewPage from './InterviewPage.tsx';
import Measures from './Measures.tsx';
import PlanDialog from './PlanDialog.tsx';
import Topics from './Topics.tsx';
import './course.css';

const SHOWN = 6; // repeats at first

// The Python course: what is learned, what to repeat, the interview
export default function CoursePage() {
  const { view } = useParams();
  const isShown = useStoredValue(courseStore).plan;
  if (!isShown) return <Navigate to={PATHS.goals} replace />;
  return view === 'interview' ? <InterviewPage /> : <Overview />;
}

function NextLesson({ lesson }: { lesson: LessonState }) {
  const { id, skill, level, title, topic, record } = lesson;
  const minutes = courseMinutes(id);
  return (
    <section className="card course-next landscape" aria-label="Next lesson">
      <div>
        <span className="row-note">
          Next lesson · {level === 'advanced' ? 'Advanced' : 'Intermediate'}
          {minutes && ` · ${minutes} min`}
        </span>
        <h2>{title}</h2>
      </div>
      <div className="course-next-actions">
        <CourseStepText step={id} skill={skill} name={title} />
        <Link className="btn" to={`#topic-${topic}`}>
          {record.theory
            ? 'Go to practice'
            : record.practice
              ? 'Go to theory'
              : 'Go to topic'}
          <Icon name="arrow-right" />
        </Link>
      </div>
    </section>
  );
}

function Overview() {
  const today = useToday();
  const planner = usePlanner(today);
  const [isPlanning, setPlanning] = useState(false);
  const [isWhole, setWhole] = useState(false); // the list of what to repeat
  const due = dueReviews(planner, today);
  const lesson = nextLesson(planner);
  const next = reviewsOf(planner, today)[0];
  return (
    <>
      <GoalsHead
        title="Python course"
        action={
          <button
            type="button"
            className="btn"
            onClick={() => setPlanning(true)}
          >
            Plan lessons
          </button>
        }
      >
        <p className="muted">30 topics · 2 levels</p>
        <CourseText
          id="python-ai"
          name="Python AI Engineer"
          label="Read the program"
        />
      </GoalsHead>
      <div className="course-overview">
        <div>
          {lesson && <NextLesson lesson={lesson} />}
          <Topics planner={planner} today={today} />
        </div>
        <div>
          <Measures planner={planner} />
          <div className="course-pair">
            <section className="card" aria-label="Repeat today">
              <div className="card-top">
                <h2>Repeat today</h2>
                {due.length > 0 && <span>{due.length}</span>}
              </div>
              {due.length > 0 ? (
                <>
                  <ReviewList
                    reviews={isWhole ? due : due.slice(0, SHOWN)}
                    today={today}
                  />
                  {due.length > SHOWN && (
                    <button
                      type="button"
                      className="add"
                      onClick={() => setWhole(!isWhole)}
                    >
                      {isWhole ? 'Show fewer' : `Show all ${due.length}`}
                    </button>
                  )}
                </>
              ) : (
                <p className="muted">
                  {next
                    ? `Nothing for today. Next: ${next.lesson.title}, ${shortDate(next.day)}.`
                    : 'A finished lesson comes back here after 1, 3, 7, 14 and 30 days.'}
                </p>
              )}
            </section>
            <InterviewCard planner={planner} today={today} />
          </div>
        </div>
      </div>
      {isPlanning && (
        <PlanDialog
          planner={planner}
          today={today}
          onClose={() => setPlanning(false)}
        />
      )}
    </>
  );
}
