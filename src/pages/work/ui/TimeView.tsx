import { useState, type SubmitEvent } from 'react';
import {
  activeProjects,
  entriesBetween,
  entryMinutes,
  findProject,
  lengthLabel,
  money,
  moneyTotal,
  reportOf,
  runningEntry,
  sumMinutes,
  usePlanner,
  type TimeEntry,
} from '@/entities/planner/index.ts';
import { startTracking } from '@/features/track-time/index.ts';
import {
  addDays,
  clockOf,
  groupBy,
  monthStart,
  monthTitle,
  shortDate,
  timeLabel,
  useDayParam,
  weekLabel,
  weekOf,
} from '@/shared/lib/index.ts';
import {
  color,
  Icon,
  PrintButton,
  Segment,
  WeekSwitch,
} from '@/shared/ui/index.ts';
import EntryEditor, { type EntryDraft } from './EntryEditor.tsx';
import SlotsView from './SlotsView.tsx';
import WorkTabs from './WorkTabs.tsx';
import './time.css';

const VIEWS = [
  ['week', 'Week'],
  ['month', 'Month'],
  ['slots', 'By hour'],
] as const;
type View = (typeof VIEWS)[number][0];

export default function TimeView() {
  const { now, today, day, openDay } = useDayParam();
  const planner = usePlanner(today);
  const [view, setView] = useState<View>('week');
  const monthly = view === 'month';
  const [note, setNote] = useState('');
  const [project, setProject] = useState('');
  const [edited, setEdited] = useState<EntryDraft | null>(null);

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

  const start = (event: SubmitEvent) => {
    event.preventDefault();
    startTracking({ project: project || null, note: note.trim() });
    setNote('');
  };
  const again = (entry: TimeEntry) =>
    startTracking({
      project: findProject(planner, entry.project)?.id ?? null,
      note: entry.note,
      task: entry.task,
    });

  const edit = (entry: TimeEntry) =>
    setEdited({
      ...entry,
      from: clockOf(entry.start),
      to: clockOf(entry.end ?? entry.start),
    });
  const add = (date: string, start: string, end: string) =>
    setEdited({
      project: project || null,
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
      <div className="page-head">
        <div>
          <h1>Time</h1>
          <p className="muted">
            {period}: {lengthLabel(total)}
            {earned && `, ${earned}`}
          </p>
        </div>
        <div className="head-actions">
          <WorkTabs />
          <Segment
            label="Time view"
            options={VIEWS}
            value={view}
            onChange={setView}
          />
          <WeekSwitch
            label="Now"
            names={monthly ? ['Previous month', 'Next month'] : undefined}
            onPrevious={() =>
              openDay(monthly ? monthStart(day, -1) : addDays(day, -7))
            }
            onReset={() => openDay(today)}
            onNext={() =>
              openDay(monthly ? monthStart(day, 1) : addDays(day, 7))
            }
          />
          <PrintButton name={`Time, ${period}`} />
        </div>
      </div>
      {!running && (
        <form className="card time-start" data-noprint onSubmit={start}>
          <input
            aria-label="What are you working on"
            placeholder="What are you working on?"
            enterKeyHint="go"
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
          <select
            aria-label="Project"
            value={project}
            onChange={(event) => setProject(event.target.value)}
          >
            <option value="">No project</option>
            {activeProjects(planner).map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
          <button type="submit" className="btn">
            <Icon name="play" />
            Start
          </button>
        </form>
      )}
      <div className="time" data-view={view}>
        {view === 'slots' ? (
          <div>
            <SlotsView
              entries={slots}
              day={day}
              today={today}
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
          <section className="card time-list" aria-label="Entries">
            <div className="card-top">
              <h2>Entries</h2>
              <button
                type="button"
                className="add"
                onClick={() => add(day, '10:00', '11:00')}
              >
                <Icon name="plus" />
                Add by hand
              </button>
            </div>
            {entries.length === 0 && (
              <p className="muted">No entries for this time.</p>
            )}
            {[...groupBy(entries, (entry) => entry.date)].map(
              ([date, list]) => (
                <div key={date} className="time-day">
                  <h3>
                    {shortDate(date)}
                    <span>{lengthLabel(sumMinutes(list))}</span>
                  </h3>
                  <ul>
                    {list.map((entry) => {
                      const title = entry.note || nameOf(entry.project);
                      return (
                        <li
                          key={entry.id}
                          className="tinted"
                          style={color(colorOf(entry.project))}
                        >
                          <button
                            type="button"
                            className="time-entry"
                            onClick={() => edit(entry)}
                          >
                            <b>{title}</b>
                            <span>
                              <i className="dot" />
                              {nameOf(entry.project)}
                              {entry.invoice && ', billed'}
                            </span>
                          </button>
                          <span className="time-span">
                            <b>{lengthLabel(entryMinutes(entry))}</b>
                            {timeLabel(clockOf(entry.start))}–
                            {timeLabel(clockOf(entry.end ?? entry.start))}
                          </span>
                          <button
                            type="button"
                            className="icon-button"
                            title="Continue"
                            aria-label={`Continue: ${title}`}
                            onClick={() => again(entry)}
                          >
                            <Icon name="play" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ),
            )}
          </section>
        )}
        {report.length > 0 && (
          <section className="card time-report" aria-label="By project">
            <h2>By project</h2>
            <ul>
              {report.map((row) => (
                <li
                  key={row.project}
                  className="tinted"
                  style={color(
                    colorOf(row.project),
                    total ? row.minutes / total : 0,
                  )}
                >
                  <b>{nameOf(row.project)}</b>
                  <span>{lengthLabel(row.minutes)}</span>
                  <i />
                  {row.amount !== null && (
                    <small>{money(row.amount, row.currency)}</small>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
      {edited && (
        <EntryEditor
          draft={edited}
          planner={planner}
          onClose={() => setEdited(null)}
        />
      )}
    </>
  );
}
