import { useState } from 'react';
import { useSearchParams } from 'react-router';
import {
  activeProjects,
  entriesBetween,
  findProject,
  lengthLabel,
  moneyTotal,
  reportOf,
  runningEntry,
  sumMinutes,
  usePlanner,
  type TimeEntry,
} from '@/entities/planner/index.ts';
import {
  addDays,
  clockOf,
  monthStart,
  monthTitle,
  useDayParam,
  useNow,
  rangeLabel,
  weekLabel,
  weekOf,
} from '@/shared/lib/index.ts';
import { PeriodSwitch, PrintButton, Segment } from '@/shared/ui/index.ts';
import { PlannerHead } from '@/widgets/section-tabs/index.ts';
import EntryEditor, { type EntryDraft } from './EntryEditor.tsx';
import EntryList from './EntryList.tsx';
import ProjectReport from './ProjectReport.tsx';
import SlotsView from './SlotsView.tsx';
import StartForm from './StartForm.tsx';
import './time.css';

const VIEWS = [
  ['week', 'Week'],
  ['month', 'Month'],
  ['slots', 'By hour'],
] as const;
type View = (typeof VIEWS)[number][0];

const draftOf = (entry: TimeEntry): EntryDraft => ({
  ...entry,
  from: clockOf(entry.start),
  to: clockOf(entry.end ?? entry.start),
});

export default function TimeView() {
  const now = useNow();
  const { today, day, openDay } = useDayParam();
  const planner = usePlanner(today);
  const [view, setView] = useState<View>('week');
  const monthly = view === 'month';
  const [project, setProject] = useState<string | null>(null);
  // ?entry=id comes from a report: the entry opens at once.
  const [params, setParams] = useSearchParams();
  const [edited, setEdited] = useState<EntryDraft | null>(() => {
    const asked = planner.time.find(({ id }) => id === params.get('entry'));
    return asked && asked.end !== null ? draftOf(asked) : null;
  });
  const closeEditor = () => {
    setEdited(null);
    if (!params.has('entry')) return;
    const rest = new URLSearchParams(params);
    rest.delete('entry');
    void setParams(rest, { replace: true, preventScrollReset: true });
  };

  const week = weekOf(day);
  const from = monthly ? monthStart(day) : (week[0] ?? day);
  const to = monthly ? addDays(monthStart(day, 1), -1) : (week[6] ?? day);
  const entries = entriesBetween(planner, from, to);
  const report = reportOf(planner, entries);
  const total = sumMinutes(entries);
  const earned = moneyTotal(report);
  const period = monthly ? monthTitle(day) : weekLabel(day);
  const nameOf = (id: string | null) =>
    findProject(planner, id)?.name ?? 'No project';
  const colorOf = (id: string | null) =>
    findProject(planner, id)?.color ?? 'var(--ring)';

  const edit = (entry: TimeEntry) => setEdited(draftOf(entry));
  const add = (date: string, start: string, end: string) =>
    setEdited({
      project,
      note: '',
      date,
      from: start,
      to: end,
    });

  const running = runningEntry(planner);
  // An entry of the last Sunday may go on after midnight.
  const slots = [
    ...entriesBetween(planner, addDays(from, -1), to),
    ...(running ? [running] : []),
  ];

  return (
    <>
      <PlannerHead
        planner={planner}
        work
        title="Time"
        action={
          <PrintButton
            name={`Time, ${monthly ? period : rangeLabel({ from, to })}`}
          />
        }
      >
        <Segment
          label="Time view"
          options={VIEWS}
          value={view}
          onChange={setView}
        />
        <PeriodSwitch
          label="Now"
          monthly={monthly}
          day={day}
          today={today}
          onOpen={openDay}
        />
      </PlannerHead>
      <StartForm
        running={running !== undefined}
        projects={activeProjects(planner)}
        project={project}
        onProject={setProject}
      />
      <p className="time-period">
        <span>{period}</span>
        <span>
          {lengthLabel(total)}
          {earned && `, ${earned}`}
        </span>
      </p>

      <div className="time" data-view={view}>
        {view === 'slots' ? (
          <div>
            <SlotsView
              entries={slots}
              day={day}
              now={now}
              nameOf={nameOf}
              colorOf={colorOf}
              onOpen={edit}
              onAdd={add}
            />
            <p className="muted time-tip">
              Tap an entry to edit it or an empty place to add a new one.
            </p>
          </div>
        ) : (
          <EntryList
            planner={planner}
            entries={entries}
            nameOf={nameOf}
            colorOf={colorOf}
            onEdit={edit}
            onAdd={() => add(day, '10:00', '11:00')}
          />
        )}
        {report.length > 0 && (
          <ProjectReport
            report={report}
            total={total}
            nameOf={nameOf}
            colorOf={colorOf}
          />
        )}
      </div>
      {edited && (
        <EntryEditor draft={edited} planner={planner} onClose={closeEditor} />
      )}
    </>
  );
}
