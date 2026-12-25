import { useState, type SubmitEvent } from 'react';
import {
  activeProjects,
  clockOf,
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
  dayAndMonth,
  fromDay,
  groupBy,
  monthName,
  monthStart,
  shortDate,
  useDayParam,
  weekOf,
} from '@/shared/lib/index.ts';
import { color, Icon, PrintButton, WeekSwitch } from '@/shared/ui/index.ts';
import EntryEditor, { type EntryDraft } from './EntryEditor.tsx';
import SlotsView from './SlotsView.tsx';
import WorkTabs from './WorkTabs.tsx';
import './time.css';

const VIEWS = { week: 'Неделя', month: 'Месяц', slots: 'По часам' };
type View = keyof typeof VIEWS;
const VIEW_IDS = Object.keys(VIEWS) as View[];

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
  const period = monthly
    ? `${monthName(day)} ${fromDay(day).getFullYear()}`
    : `${dayAndMonth(from)} – ${dayAndMonth(to)}`;
  const nameOf = (id: string | null) =>
    findProject(planner, id)?.name ?? 'Без проекта';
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
          <h1>Время</h1>
          <p className="muted">
            {period}: {lengthLabel(total)}
            {earned && `, ${earned}`}
          </p>
        </div>
        <div className="head-actions">
          <WorkTabs />
          <div className="segment" role="group" aria-label="Вид времени">
            {VIEW_IDS.map((id) => (
              <button
                type="button"
                key={id}
                aria-pressed={view === id}
                onClick={() => setView(id)}
              >
                {VIEWS[id]}
              </button>
            ))}
          </div>
          <WeekSwitch
            label="Сейчас"
            names={monthly ? ['Прошлый месяц', 'Следующий месяц'] : undefined}
            onPrevious={() =>
              openDay(monthly ? monthStart(day, -1) : addDays(day, -7))
            }
            onReset={() => openDay(today)}
            onNext={() =>
              openDay(monthly ? monthStart(day, 1) : addDays(day, 7))
            }
          />
          <PrintButton name={`Время, ${period}`} />
        </div>
      </div>
      {!running && (
        <form className="card time-start" data-noprint onSubmit={start}>
          <input
            aria-label="Чем занимаетесь"
            placeholder="Чем занимаетесь?"
            enterKeyHint="go"
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
          <select
            aria-label="Проект"
            value={project}
            onChange={(event) => setProject(event.target.value)}
          >
            <option value="">Без проекта</option>
            {activeProjects(planner).map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
          <button type="submit" className="btn">
            <Icon name="play" />
            Начать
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
              Нажмите на запись, чтобы поправить её, или на пустое место, чтобы
              добавить новую.
            </p>
          </div>
        ) : (
          <section className="card time-list" aria-label="Записи">
            <div className="card-top">
              <h2>Записи</h2>
              <button
                type="button"
                className="add"
                onClick={() => add(day, '10:00', '11:00')}
              >
                <Icon name="plus" />
                Вручную
              </button>
            </div>
            {entries.length === 0 && (
              <p className="muted">За это время записей нет.</p>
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
                              {entry.invoice && ', в счёте'}
                            </span>
                          </button>
                          <span className="time-span">
                            <b>{lengthLabel(entryMinutes(entry))}</b>
                            {clockOf(entry.start)}–
                            {clockOf(entry.end ?? entry.start)}
                          </span>
                          <button
                            type="button"
                            className="icon-button"
                            title="Продолжить"
                            aria-label={`Продолжить: ${title}`}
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
          <section className="card time-report" aria-label="По проектам">
            <h2>По проектам</h2>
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
