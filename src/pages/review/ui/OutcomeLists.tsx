import type { ReviewOutcome } from '@/entities/planner/index.ts';
import { longDate, weekLabel } from '@/shared/lib/index.ts';

const NAMES: [list: keyof ReviewOutcome, name: string][] = [
  ['pinned', 'Top three'],
  ['moved', 'Moved'],
  ['added', 'New tasks'],
  ['inbox', 'Back to the inbox'],
  ['someday', 'Put off to Someday'],
  ['done', 'Completed in the review'],
  ['closed', 'Done after the week was counted'],
  ['skipped', 'Skipped repeats'],
  ['milestones', 'Milestones with a new date'],
  ['left', 'Left as they are'],
];

// Titles under what happens to them. `next` is the Monday of the planned week.
export default function OutcomeLists(props: {
  outcome: ReviewOutcome;
  next: string;
}) {
  const { outcome, next } = props;
  const lists = NAMES.filter(([list]) => outcome[list].length > 0);
  if (lists.length === 0)
    return <p className="muted">Nothing changes in the plan.</p>;
  return (
    <div className="review-outcome">
      {lists.map(([list, name]) => (
        <section key={list} aria-label={name}>
          <h3>
            {name}: {outcome[list].length}
          </h3>
          <ul>
            {outcome[list].map(({ title, date }, i) => (
              <li key={i}>
                {title}
                {(list === 'moved' || list === 'added' || date) && (
                  <span>{date ? longDate(date) : weekLabel(next)}</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
