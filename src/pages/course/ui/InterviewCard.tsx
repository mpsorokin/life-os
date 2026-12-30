import { useNavigate } from 'react-router';
import {
  advancedConditions,
  changePlanner,
  changeWithUndo,
  COURSE_MODULES,
  lastInterview,
  openInterview,
  PASS_MODULE,
  QUESTION_TOPICS,
  removeInterview,
  scoreOf,
  startInterview,
  weakTopics,
  type Interview,
  type Planner,
} from '@/entities/planner/index.ts';
import { PATHS } from '@/shared/config/index.ts';
import { fullDate, uid } from '@/shared/lib/index.ts';
import { Fold, Icon, IconButton, ShareBar } from '@/shared/ui/index.ts';
import { percent } from '../model/percent.ts';

interface Props {
  planner: Planner;
  today: string;
}

const TOPICS = COURSE_MODULES.flatMap(({ topics }) => topics);

function Result({ last }: { last: Interview }) {
  const score = scoreOf(last);
  const weak = weakTopics(score);
  return (
    <>
      <p>
        Last result: <b>{percent(score.total)}</b>, {fullDate(last.date)}
      </p>
      <ul className="course-modules">
        {score.modules.map((share, i) => (
          <li key={COURSE_MODULES[i]?.name}>
            <span>{COURSE_MODULES[i]?.name}</span>
            <b data-weak={share < PASS_MODULE || undefined}>
              {percent(share)}
              {share < PASS_MODULE && ', weak'}
            </b>
            <ShareBar share={share} />
          </li>
        ))}
      </ul>
      {weak.length > 0 && (
        <p className="box">
          To repeat: {weak.map((topic) => TOPICS[topic - 1]).join(', ')}
        </p>
      )}
    </>
  );
}

// The interview, its results and what is left before the advanced level
export default function InterviewCard({ planner, today }: Props) {
  const navigate = useNavigate();
  const open = openInterview(planner);
  const last = lastInterview(planner);
  const conditions = advancedConditions(planner);
  const finished = planner.interviews.filter((one) => one.finished).reverse();
  const hasWeak = last !== undefined && weakTopics(scoreOf(last)).length > 0;

  const start = (before?: Interview) => {
    changePlanner((p) => startInterview(p, uid(), today, before));
    void navigate(PATHS.courseInterview);
  };

  return (
    <section className="card course-interview" aria-label="Interview">
      <h2>Interview</h2>
      {last ? (
        <Result last={last} />
      ) : (
        <p className="muted">
          Sixty questions. Answer each one aloud and mark yourself how well you
          knew it.
        </p>
      )}
      <div className="form-actions">
        {open ? (
          <button
            type="button"
            className="btn"
            onClick={() => void navigate(PATHS.courseInterview)}
          >
            Continue, {Object.keys(open.answers).length} of{' '}
            {QUESTION_TOPICS.length}
          </button>
        ) : (
          <>
            {hasWeak && (
              <button type="button" className="btn" onClick={() => start(last)}>
                Only the weak topics
              </button>
            )}
            <button
              type="button"
              className={hasWeak ? 'btn soft' : 'btn'}
              onClick={() => start()}
            >
              {last ? 'All 60 again' : 'Start the interview'}
            </button>
          </>
        )}
      </div>
      <h3>To open the advanced level</h3>
      <ul className="course-conditions">
        {conditions.map(({ name, value, isMet }) => (
          <li key={name} data-met={isMet || undefined}>
            <Icon name={isMet ? 'circle-check' : 'lock'} />
            <span>{name}</span>
            <b>
              {value}
              <span className="sr-only">{isMet ? ', met' : ', not met'}</span>
            </b>
          </li>
        ))}
      </ul>
      {finished.length > 0 && (
        <Fold title={`Earlier results: ${finished.length}`}>
          {() => (
            <ul className="course-tries">
              {finished.map((one) => (
                <li key={one.id}>
                  <span>{fullDate(one.date)}</span>
                  <b>{percent(scoreOf(one).total)}</b>
                  <IconButton
                    icon="trash-2"
                    label={`Delete the result of ${fullDate(one.date)}`}
                    onClick={() =>
                      changeWithUndo(
                        (p) => removeInterview(p, one.id),
                        'Result deleted',
                      )
                    }
                  />
                </li>
              ))}
            </ul>
          )}
        </Fold>
      )}
    </section>
  );
}
