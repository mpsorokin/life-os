import { useLocation } from 'react-router';
import {
  changePlanner,
  COURSE_MODULES,
  CourseText,
  DIRECTIONS,
  lessonsOf,
  retentionOf,
  reviewsOf,
  setLessonPart,
  type LessonPart,
  type LessonState,
  type Planner,
} from '@/entities/planner/index.ts';
import { shortDate, useReveal } from '@/shared/lib/index.ts';
import { CheckButton, color, Icon } from '@/shared/ui/index.ts';
import { percent } from '../model/percent.ts';

interface Props {
  planner: Planner;
  today: string;
}

const PARTS: [part: LessonPart, name: string][] = [
  ['theory', 'Theory'],
  ['practice', 'Practice'],
];

const isShut = ({ waits, record }: LessonState) =>
  waits.length > 0 && !record.theory && !record.practice;

function Marks({ lesson, today }: { lesson?: LessonState; today: string }) {
  // The step was deleted from the roadmap.
  if (!lesson) return <span className="muted">Not in the roadmap</span>;
  const { id, title, level, record } = lesson;
  if (isShut(lesson))
    return (
      <span className="course-lock">
        <Icon name="lock" />
        Opens later
      </span>
    );
  return (
    <div className="course-marks">
      {PARTS.map(([part, name]) => (
        <span key={part}>
          <CheckButton
            checked={record[part] !== undefined}
            label={`${name}, ${level}: ${title}`}
            onToggle={() =>
              changePlanner((p) =>
                setLessonPart(p, id, part, record[part] ? null : today),
              )
            }
          />
          <i aria-hidden="true">{name}</i>
        </span>
      ))}
      <CourseText id={id} name={`${title}, ${level}`} />
    </div>
  );
}

const doneLabel = (lessons: LessonState[]) =>
  `${lessons.filter(({ step }) => step.done).length} of ${lessons.length}`;

// Thirty topics by module, the two levels side by side
export default function Topics({ planner, today }: Props) {
  const { hash, key } = useLocation();
  const current = hash.startsWith('#topic-') ? hash.slice(1) : null;
  useReveal(current, key);
  const lessons = lessonsOf(planner);
  const reviews = reviewsOf(planner, today); // the earliest first
  return (
    <section className="card course-topics" aria-label="Topics">
      <h2>Topics</h2>
      <p className="muted">
        Complete both theory and practice to finish a lesson.
      </p>
      <table className="tinted" style={color(DIRECTIONS.python.color)}>
        <thead>
          <tr>
            <th scope="col">Topic</th>
            <th scope="col">Intermediate</th>
            <th scope="col">Advanced</th>
            <th scope="col">Retention</th>
            <th scope="col">Next repeat</th>
          </tr>
        </thead>
        {COURSE_MODULES.map(({ name, topics }, module) => {
          const numbers = topics.map((_, i) => module * topics.length + i + 1);
          const ofLevel = (level: LessonState['level']) =>
            lessons.filter(
              (one) => one.level === level && numbers.includes(one.topic),
            );
          const first = ofLevel('intermediate');
          const second = ofLevel('advanced');
          return (
            <tbody key={name}>
              <tr className="course-module">
                <th scope="rowgroup" colSpan={5}>
                  {name}
                  <span>
                    Intermediate {doneLabel(first)}, advanced{' '}
                    {doneLabel(second)}
                  </span>
                </th>
              </tr>
              {topics.map((title, i) => {
                const topic = numbers[i];
                const id = `topic-${topic}`;
                const both = lessons.filter((one) => one.topic === topic);
                const review = reviews.find(
                  ({ lesson }) => lesson.topic === topic,
                );
                const advanced = second.find((one) => one.topic === topic);
                const retention = retentionOf(both.map(({ record }) => record));
                const isDone = both.some(({ step }) => step.done);
                return (
                  <tr
                    key={title}
                    id={id}
                    tabIndex={-1}
                    aria-current={current === id ? 'location' : undefined}
                  >
                    <th scope="row">{title}</th>
                    <td data-name="Intermediate">
                      <Marks
                        lesson={first.find((one) => one.topic === topic)}
                        today={today}
                      />
                    </td>
                    <td
                      data-name="Advanced"
                      data-empty={(advanced && isShut(advanced)) || undefined}
                    >
                      <Marks lesson={advanced} today={today} />
                    </td>
                    <td
                      data-name="Retention"
                      data-empty={retention === null || undefined}
                    >
                      {percent(retention)}
                    </td>
                    <td
                      data-name="Next repeat"
                      data-empty={(!review && !isDone) || undefined}
                    >
                      {review
                        ? review.day <= today
                          ? 'Today'
                          : shortDate(review.day)
                        : isDone
                          ? 'All repeated'
                          : '–'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          );
        })}
      </table>
    </section>
  );
}
