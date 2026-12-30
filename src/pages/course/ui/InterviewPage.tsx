import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import {
  answerQuestion,
  changePlanner,
  changeWithUndo,
  COURSE_MODULES,
  finishInterview,
  openInterview,
  QUESTIONS_IN_MODULE,
  removeInterview,
  usePlanner,
  type Interview,
} from '@/entities/planner/index.ts';
import { GradeButtons } from '@/features/review-lesson/index.ts';
import { PATHS } from '@/shared/config/index.ts';
import { counted, useToday } from '@/shared/lib/index.ts';
import { ShareBar } from '@/shared/ui/index.ts';
import { GoalsHead } from '@/widgets/section-tabs/index.ts';
import { QUESTIONS } from '../model/questions.ts';

// The first question without an answer from the place on, then from the beginning
function nextOpen({ answers }: Interview, from: number): number | null {
  const open = QUESTIONS.flatMap((_, i) => (answers[i + 1] ? [] : i));
  return open.find((i) => i >= from) ?? open[0] ?? null;
}

export default function InterviewPage() {
  const planner = usePlanner(useToday());
  const interview = openInterview(planner);
  return interview ? (
    <Questions key={interview.id} interview={interview} />
  ) : (
    <Navigate to={PATHS.course} replace />
  );
}

// One question at a time. Every mark is stored at once, so the interview can be left and
// continued later.
function Questions({ interview }: { interview: Interview }) {
  const today = useToday();
  const navigate = useNavigate();
  const [at, setAt] = useState(() => nextOpen(interview, 0) ?? 0);
  const heading = useRef<HTMLHeadingElement>(null);
  const wasAt = useRef(at);
  // The next question is read out, and the keyboard goes on from it.
  useEffect(() => {
    if (wasAt.current !== at) heading.current?.focus();
    wasAt.current = at;
  }, [at]);

  const { id, answers } = interview;
  const left = QUESTIONS.length - Object.keys(answers).length;
  const module = COURSE_MODULES[Math.floor(at / QUESTIONS_IN_MODULE)]?.name;
  const question = QUESTIONS[at] ?? '';
  const number = at + 1; // the answers go by it
  return (
    <>
      <GoalsHead
        title="Interview"
        action={
          <Link className="btn soft" to={PATHS.course}>
            Pause
          </Link>
        }
      >
        <p className="muted">
          Answer aloud without notes, then grade your answer.
        </p>
      </GoalsHead>
      <section className="card course-question" aria-label="Question">
        <div className="card-top">
          <span>{module}</span>
          <span>
            {number} of {QUESTIONS.length}
          </span>
        </div>
        <ShareBar share={1 - left / QUESTIONS.length} />
        <h2 ref={heading} tabIndex={-1}>
          {question}
        </h2>
        <GradeButtons
          label={`My answer to: ${question}`}
          value={answers[number]}
          onChoose={(grade) => {
            changePlanner((p) => answerQuestion(p, id, number, grade));
            const others = { ...answers, [number]: grade };
            setAt(nextOpen({ ...interview, answers: others }, number) ?? at);
          }}
        />
        <div className="form-actions">
          <button
            type="button"
            className="btn soft"
            disabled={at === 0}
            onClick={() => setAt(at - 1)}
          >
            Previous
          </button>
          <button
            type="button"
            className="btn soft"
            disabled={at === QUESTIONS.length - 1}
            onClick={() => setAt(at + 1)}
          >
            {answers[number] ? 'Next' : 'Skip'}
          </button>
        </div>
        <p className="muted">
          {left === 0
            ? 'Every question has a mark.'
            : `${counted(left, 'question')} without a mark. In the result they count as not known.`}
        </p>
        <div className="form-actions">
          <button
            type="button"
            className="btn"
            onClick={() => {
              changeWithUndo(
                (p) => finishInterview(p, id, today),
                'Interview finished',
              );
              void navigate(PATHS.course);
            }}
          >
            Finish and see the result
          </button>
          <button
            type="button"
            className="btn soft"
            onClick={() => {
              changeWithUndo(
                (p) => removeInterview(p, id),
                'Interview deleted',
              );
              void navigate(PATHS.course);
            }}
          >
            Delete this try
          </button>
        </div>
      </section>
    </>
  );
}
