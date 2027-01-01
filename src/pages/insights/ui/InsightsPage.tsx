import { useHref, useLocation, useSearchParams } from 'react-router';
import { profileStore } from '@/entities/account/index.ts';
import {
  DIRECTIONS,
  doneTimes,
  findProject,
  usePlanner,
} from '@/entities/planner/index.ts';
import {
  fullDate,
  planDay,
  useNow,
  useStoredValue,
} from '@/shared/lib/index.ts';
import {
  PageNavigation,
  PageHead,
  PrintButton,
  Segment,
} from '@/shared/ui/index.ts';
import { isOneDay, periodOf, rangeLabel } from '../model/period.ts';
import { GROUPS, readQuery, type Group } from '../model/query.ts';
import Goals from './Goals.tsx';
import Lifestyle from './Lifestyle.tsx';
import Productivity from './Productivity.tsx';
import type { GroupProps } from './props.ts';
import Time from './Time.tsx';
import Tools from './Tools.tsx';
import { useHistory } from './useHistory.ts';
import './insights.css';

const VIEWS: Record<Group, (props: GroupProps) => React.ReactNode> = {
  productivity: Productivity,
  time: Time,
  goals: Goals,
  lifestyle: Lifestyle,
};

export default function InsightsPage() {
  const now = useNow();
  const today = planDay(now);
  const planner = usePlanner(today);
  const { units } = useStoredValue(profileStore);
  const [params, setParams] = useSearchParams();
  const own = useHref(useLocation().pathname);
  const history = useHistory(planner);

  const query = readQuery(params, today);
  const period = periodOf(query.period, query.day, today, query.own);
  const project = findProject(planner, query.project);
  // A project that is gone filters nothing.
  const filter = { project: project?.id ?? null, dir: query.dir };
  const View = VIEWS[query.group];
  const groupName = GROUPS.find(([id]) => id === query.group)?.[1];

  const change = (patch: Record<string, string | null>) => {
    // The address changes a moment before the next page is drawn. The filters of a
    // report that is being left do not belong there.
    if (window.location.pathname !== own) return;
    void setParams(
      (before) => {
        const next = new URLSearchParams(before);
        for (const [key, value] of Object.entries(patch))
          if (value === null) next.delete(key);
          else next.set(key, value);
        return next;
      },
      { replace: true, preventScrollReset: true },
    );
  };

  const changes = history ?? [];
  const since = changes.reduce<string | null>(
    (first, { day }) => (first !== null && first < day ? first : day),
    null,
  );
  const filters = [
    project && `Project: ${project.name}`,
    query.dir && `Direction: ${DIRECTIONS[query.dir].name}`,
  ].filter(Boolean);

  // The tasks of one day are printed alone, without the main numbers and the day before.
  const isDayReport = query.group === 'productivity' && isOneDay(period);

  return (
    <div className="insights" data-day={isDayReport || undefined}>
      <PageHead
        title="Insights"
        about={
          <>
            {rangeLabel(period.ahead ? { ...period, to: period.end } : period)}
            {!period.ahead && (
              <span className="versus">
                , compared with {rangeLabel(period.before)}
              </span>
            )}
            {filters.length > 0 && `. ${filters.join('. ')}`}
          </>
        }
      >
        <PageNavigation>
          <Segment
            label="Reports"
            options={GROUPS}
            value={query.group}
            onChange={(group) => change({ group, show: null })}
          />
        </PageNavigation>
        <Tools
          planner={planner}
          query={{ ...query, ...filter }}
          period={period}
          today={today}
          onChange={(patch) => change({ ...patch, show: null })}
        />
        <PrintButton name={`Insights, ${groupName}, ${rangeLabel(period)}`} />
      </PageHead>
      {period.ahead ? (
        <section className="card">
          <h2>This period has not begun yet</h2>
          <p className="muted">There is nothing to count.</p>
        </section>
      ) : (
        history !== undefined && (
          <>
            <div className="insights-cards">
              <View
                planner={planner}
                changes={changes}
                since={since}
                times={doneTimes(changes)}
                period={period}
                filter={filter}
                today={today}
                now={now}
                units={units}
                metric={query.metric}
                onMetric={(metric) => change({ metric })}
                show={query.show}
                onShow={(show) => change({ show })}
              />
            </div>
            <p className="muted insights-since">
              {history === null
                ? 'This browser does not keep the history of changes. When a task was done, moved or added is not known.'
                : since
                  ? `Moves, moments of completion and earlier plans are known since ${fullDate(since)}.`
                  : 'The history of changes is still empty: it begins with your first change. The example leaves no trace in it.'}
              {period.to < period.end && ' The days ahead do not count.'}
            </p>
          </>
        )
      )}
    </div>
  );
}
