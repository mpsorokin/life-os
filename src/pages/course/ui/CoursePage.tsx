import { useState } from 'react';
import { Navigate, useParams } from 'react-router';
import {
  CourseText,
  courseStore,
  dueReviews,
  reviewsOf,
  usePlanner,
} from '@/entities/planner/index.ts';
import { ReviewList } from '@/features/review-lesson/index.ts';
import { PATHS } from '@/shared/config/index.ts';
import { shortDate, useStoredValue, useToday } from '@/shared/lib/index.ts';
import { PageHead } from '@/shared/ui/index.ts';
import { GoalsTabs } from '@/widgets/section-tabs/index.ts';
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

function Overview() {
  const today = useToday();
  const planner = usePlanner(today);
  const [isPlanning, setPlanning] = useState(false);
  const [isWhole, setWhole] = useState(false); // the list of what to repeat
  const due = dueReviews(planner, today);
  const next = reviewsOf(planner, today)[0];
  return (
    <>
      <PageHead
        title="Python course"
        about="Thirty topics on two levels. A lesson is done once its theory and its practice are."
      >
        <GoalsTabs />
        <button type="button" className="btn" onClick={() => setPlanning(true)}>
          Plan lessons
        </button>
      </PageHead>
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
          <CourseText
            id="python-ai"
            name="Python AI Engineer"
            label="Read the program"
          />
        </section>
        <InterviewCard planner={planner} today={today} />
      </div>
      <Topics planner={planner} today={today} />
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
