import { useEffect, useMemo, useRef, useState } from "react";
import { ICONS } from "./icons.js";
import { connect } from "./store.js";
import * as L from "./lib.js";
import { layoutTree } from "./model.js";

const Icon = ({ n }) => <svg className="ic" viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICONS[n] }} />;
const Dot = ({ c }) => <i className="dot" style={{ background: c }} />;
const VIEWS = [["today", "sun", "Сегодня"], ["week", "calendar-days", "Неделя"], ["habits", "repeat", "Привычки"], ["gym", "dumbbell", "Зал"], ["tree", "network", "Дерево"], ["year", "calendar", "Год"]];
const ACCENTS = { brick: ["Терракота", "#b8432b"], berry: ["Малина", "#a3263f"], pine: ["Хвоя", "#2f6655"] };
const COLORS = ["#b8432b", "#a8701a", "#22604f", "#3f7fb5", "#75628f", "#b0527a"];

function Check({ on, color, label, onClick }) {
  return <button type="button" className="ck" role="checkbox" aria-checked={on} aria-label={label} style={{ "--c": color }} onClick={onClick}>{on && <Icon n="check" />}</button>;
}

/* ───────── Дело ───────── */
function Task({ t, app, compact }) {
  const step = t.step && L.SKILLS.get(t.step.skill);
  const sub = [t.time, step ? step.name.replace(/\u00AD/g, "") : L.DIRS[t.dir].name].filter(Boolean).join(", ");
  return (
    <li className={`task ${t.done ? "ok" : ""}`} draggable={compact} onDragStart={(e) => e.dataTransfer.setData("text/plain", t.id)}>
      <Check on={t.done} color={L.DIRS[t.dir].color} label={t.title} onClick={() => app.toggleTask(t)} />
      <button type="button" className="tt" onClick={() => app.ui({ edit: t })}>
        <b>{t.title}</b><span><Dot c={L.DIRS[t.dir].color} />{sub}</span>
      </button>
    </li>
  );
}

function QuickAdd({ app, value, onDone, big }) {
  const p = value.trim() ? L.parseQuick(value) : null;
  const ref = useRef(null);
  useEffect(() => {
    const key = (e) => { if ((e.ctrlKey || e.metaKey) && e.code === "KeyK") { e.preventDefault(); ref.current?.focus(); } };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);
  const submit = (e) => {
    e.preventDefault();
    if (!p?.title) return;
    app.addTask({ title: p.title, date: p.date, time: p.time, dir: p.dir });
    app.ui({ quick: "" });
    onDone?.();
  };
  return (
    <form className={`quick ${big ? "big" : ""}`} onSubmit={submit}>
      <Icon n="plus" />
      <input ref={ref} aria-label="Добавить дело" placeholder="Зал вт 19:00" value={value} onChange={(e) => app.ui({ quick: e.target.value })} />
      {p?.title && (
        <div className="hint" role="status">
          <b>{p.title}</b>
          <span><Dot c={L.DIRS[p.dir].color} />{L.DIRS[p.dir].name}, {p.date ? `${L.D2[L.dow(p.date) - 1]}, ${L.nice(p.date)}` : "без даты"}{p.time ? `, ${p.time}` : ""}</span>
          <button type="submit" className="btn dark">Добавить</button>
        </div>
      )}
    </form>
  );
}

/* ───────── Сегодня ───────── */
function Today({ app, date }) {
  const { docs, habits, tasks } = app;
  const T = L.today(), isToday = date === T;
  const list = tasks.filter((t) => t.date === date).sort((a, b) => a.done - b.done || L.byTime(a, b));
  const hs = habits.filter((h) => L.planned(h, date));
  const left = list.filter((t) => !t.done).length;
  const doneH = hs.filter((h) => L.valueOf(docs, h.id, date) >= h.target).length;
  const share = L.score(docs, habits, tasks, date) ?? 0;
  const main = list.find((t) => t.main);
  const hour = new Date().getHours();
  const hello = hour < 5 ? "Доброй ночи" : hour < 12 ? "Доброе утро" : hour < 18 ? "Добрый день" : "Добрый вечер";
  const opens = L.unlocks(docs, list);
  const { interview } = docs.meta;
  const until = interview ? L.daysBetween(T, interview) : null;

  return (
    <>
      <div className="g1">
        <section className="hero">
          <div className="ht">
            <div className="num">{L.parse(date).getDate()}</div>
            <div className="hi">
              <p>{L.DAY[L.dow(date) - 1]}, {L.MONTH[L.parse(date).getMonth()].toLowerCase()}</p>
              <h1>{isToday ? hello : date < T ? "Как прошёл день" : "План на день"}</h1>
              <div className="hand">{left ? `Осталось ${left} ${L.plural(left, "дело", "дела", "дел")}. По одному.` : list.length ? "Всё сделано. Отдыхайте." : "Пока пусто. Это нормально."}</div>
            </div>
            <div className={`main1 ${main?.done ? "ok" : ""}`}>
              <span>Если только одно</span>
              {main ? <b>{main.title}</b> : <p>Откройте дело и отметьте его главным</p>}
              {main && <button type="button" onClick={() => app.toggleTask(main)}>{main.done ? "Вернуть" : "Готово"}</button>}
            </div>
          </div>
          <div className="wk">
            <button type="button" aria-label="Прошлая неделя" onClick={() => app.ui({ date: L.add(date, -7) })}><Icon n="chevron-left" /></button>
            {L.weekOf(date).map((d) => (
              <button type="button" key={d} className="wd" aria-current={d === date ? "date" : undefined} aria-label={`${L.DAY[L.dow(d) - 1]}, ${L.nice(d)}`} onClick={() => app.ui({ date: d })}>
                {L.D2[L.dow(d) - 1]}<b data-today={d === T || undefined}>{L.parse(d).getDate()}</b><i style={{ "--p": `${d > T ? 0 : (L.score(docs, habits, tasks, d) ?? 0) * 100}%` }} />
              </button>
            ))}
            <button type="button" aria-label="Следующая неделя" onClick={() => app.ui({ date: L.add(date, 7) })}><Icon n="chevron-right" /></button>
          </div>
        </section>
        <section className="card sum">
          <div className="ct"><h2>Итог дня</h2></div>
          <div className="ring" style={{ "--p": `${share * 100}%` }}><b>{Math.round(share * 100)}%</b><span>сделано</span></div>
          <ul className="tiles">
            <li><b>{list.length - left}/{list.length}</b>дела</li>
            <li><b>{doneH}/{hs.length}</b>привычки</li>
            <li><b>{app.weekWorkouts}/{docs.meta.goal}</b>зал</li>
          </ul>
        </section>
      </div>

      <DayLine tasks={list} isToday={isToday} />

      <div className="g3">
        <section className="card">
          <div className="ct"><h2>Дела</h2><span>{list.length - left} из {list.length}</span></div>
          <ul className="list">{list.map((t) => <Task key={t.id} t={t} app={app} />)}</ul>
          <button type="button" className="add" onClick={() => app.ui({ edit: { title: "", date, time: null, dir: "life" } })}><Icon n="plus" />Добавить дело</button>
        </section>
        <section className="card">
          <div className="ct"><h2>Привычки</h2><span>{doneH} из {hs.length}</span></div>
          <ul className="hb">
            {hs.map((h) => {
              const v = L.valueOf(docs, h.id, date), on = v >= h.target;
              return (
                <li key={h.id} style={{ "--c": h.color }} className={on ? "ok" : ""}>
                  {h.target > 1 ? (
                    <>
                      <div className="nm"><b>{h.name}</b><span>{v} из {h.target} {h.unit}</span><i className="fill" style={{ width: `${Math.min(v / h.target, 1) * 100}%` }} /></div>
                      <button type="button" className="pm" aria-label={`${h.name}: меньше`} disabled={!v} onClick={() => app.setHabit(h, date, v - 1)}>−</button>
                      <button type="button" className="pm" aria-label={`${h.name}: больше`} onClick={() => app.setHabit(h, date, v + 1)}>+</button>
                    </>
                  ) : (
                    <>
                      <div className="nm"><b>{h.name}</b></div>
                      <Check on={on} color={h.color} label={h.name} onClick={() => app.setHabit(h, date, on ? 0 : 1)} />
                    </>
                  )}
                </li>
              );
            })}
          </ul>
          {!hs.length && <p className="mut">На этот день привычек нет.</p>}
        </section>
        <div className="col">
          <section className="card open">
            <div className="ct"><h2>{isToday ? "Сегодня может открыться" : "Может открыться"}</h2></div>
            {opens.length ? opens.map((u) => (
              <div key={u.id} className="un" style={{ "--c": L.DIRS[L.TREE_DIR[L.SKILLS.get(u.id).tree]].color }}>
                <span className="sk"><Icon n={L.SKILLS.get(u.id).icon} /></span><Icon n="arrow-right" />
                <p>{u.opens.length ? u.opens.map((o) => <b key={o}>{L.SKILLS.get(o).name}</b>) : <b>{L.SKILLS.get(u.id).name} будет выучен</b>}</p>
              </div>
            )) : <p className="mut">Запланируйте последний шаг любого навыка, и здесь появится, что он откроет.</p>}
            <button type="button" className="add" onClick={() => app.ui({ view: "tree" })}><Icon n="network" />Выбрать шаг в дереве</button>
          </section>
          <Interview app={app} until={until} />
        </div>
      </div>
    </>
  );
}

function Interview({ app, until }) {
  const { interview } = app.docs.meta;
  const set = (v) => app.put("meta", { ...app.docs.meta, interview: v || null });
  if (!interview || until < 0) {
    return <label className="add date">Дата собеседования<input id="interview" type="date" value="" min={L.today()} onChange={(e) => set(e.target.value)} /></label>;
  }
  const weak = L.TREES.filter((t) => t.id !== "strength").flatMap((t) => t.skills).filter((s) => L.skillStatus(app.docs, s.id) === "started");
  return (
    <section className="note">
      <p className="hand">{until === 0 ? "Собеседование сегодня" : `${until} ${L.plural(until, "день", "дня", "дней")} до собеседования`}</p>
      <p>{weak.length ? `Начато и не закончено: ${weak.map((s) => s.name.replace(/\u00AD/g, "")).slice(0, 4).join(", ")}.` : "Начатые темы закончены."}</p>
      <label>{L.nice(interview)}<input id="interview" type="date" aria-label="Дата собеседования" value={interview} onChange={(e) => set(e.target.value)} /></label>
    </section>
  );
}

function DayLine({ tasks, isToday }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 60000); return () => clearInterval(t); }, []);
  const timed = tasks.filter((t) => t.time).sort(L.byTime);
  const from = Math.min(8 * 60, ...timed.map((t) => L.mins(t.time) - 30)), to = Math.max(22 * 60, ...timed.map((t) => L.mins(t.time) + 30));
  const at = (m) => `${((m - from) / (to - from)) * 100}%`;
  const cur = now.getHours() * 60 + now.getMinutes();
  const next = isToday && timed.find((t) => !t.done && L.mins(t.time) >= cur);
  const hours = []; for (let h = Math.ceil(from / 60); h * 60 <= to; h += 2) hours.push(h);
  let last = -1e9, row = 0;
  if (!timed.length) return null;
  return (
    <section className="card line">
      <div className="ct"><h2>Линия дня</h2>{next && <span>Дальше: {next.title}, {next.time}</span>}</div>
      <div className="lw"><div className="tl">
        <i className="past" style={{ width: isToday ? at(Math.min(Math.max(cur, from), to)) : 0 }} />
        {hours.map((h) => <span key={h} className="h" style={{ left: at(h * 60) }}>{h}:00</span>)}
        {timed.map((t) => {
          const m = L.mins(t.time);
          row = m - last < 225 ? 1 - row : 0; last = m; // соседние подписи чередуем сверху и снизу
          return (
            <span key={t.id} style={{ "--c": L.DIRS[t.dir].color, left: at(m) }} className={`ev ${t.done ? "ok" : ""}`} data-row={row}>
              <b>{t.title}</b><i />
            </span>
          );
        })}
        {isToday && cur >= from && cur <= to && <i className="now" title="Сейчас" style={{ left: at(cur) }} />}
      </div></div>
    </section>
  );
}

/* ───────── Неделя ───────── */
function Week({ app, date }) {
  const days = L.weekOf(date), T = L.today();
  const [over, setOver] = useState(null);
  const drop = (d) => ({
    onDragOver: (e) => { e.preventDefault(); setOver(d ?? "inbox"); },
    onDragLeave: () => setOver(null),
    onDrop: (e) => { e.preventDefault(); setOver(null); const t = app.tasks.find((x) => x.id === e.dataTransfer.getData("text/plain")); if (t) app.saveTask({ ...t, date: d, time: d ? t.time : null }); },
    "data-over": over === (d ?? "inbox") || undefined,
  });
  return (
    <>
      <div className="vh">
        <h1>{L.nice(days[0])} – {L.nice(days[6])}</h1>
        <div className="seg">
          <button type="button" aria-label="Прошлая неделя" onClick={() => app.ui({ date: L.add(date, -7) })}><Icon n="chevron-left" /></button>
          <button type="button" onClick={() => app.ui({ date: T })}>Эта неделя</button>
          <button type="button" aria-label="Следующая неделя" onClick={() => app.ui({ date: L.add(date, 7) })}><Icon n="chevron-right" /></button>
        </div>
      </div>
      <div className="wg">
        {days.map((d, i) => (
          <section key={d} className={`dc p${i % 4}`} data-today={d === T || undefined} {...drop(d)}>
            <button type="button" className="dh" onClick={() => app.ui({ view: "today", date: d })}><b>{L.parse(d).getDate()}</b>{L.DAY[i]}</button>
            <ul className="list">{app.tasks.filter((t) => t.date === d).sort(L.byTime).map((t) => <Task key={t.id} t={t} app={app} compact />)}</ul>
            <button type="button" className="add" onClick={() => app.ui({ edit: { title: "", date: d, time: null, dir: "life" } })}><Icon n="plus" />Добавить</button>
          </section>
        ))}
        <section className="dc inbox" {...drop(null)}>
          <div className="dh"><Icon n="inbox" />Без даты</div>
          <ul className="list">{app.tasks.filter((t) => !t.date).map((t) => <Task key={t.id} t={t} app={app} compact />)}</ul>
          <button type="button" className="add" onClick={() => app.ui({ edit: { title: "", date: null, time: null, dir: "life" } })}><Icon n="plus" />Добавить</button>
        </section>
      </div>
      <p className="mut tip">Перетащите дело на другой день или нажмите на него, чтобы изменить дату.</p>
    </>
  );
}

/* ───────── Привычки ───────── */
function Habits({ app, date }) {
  const { docs, habits } = app, T = L.today(), days = L.weekOf(date);
  const from = L.add(L.weekOf(T)[0], -28);
  return (
    <>
      <div className="vh">
        <div><h1>Привычки</h1><p className="mut">Пропуск ничего не обнуляет, считаем дни, а не серию.</p></div>
        <div className="seg">
          <button type="button" aria-label="Прошлая неделя" onClick={() => app.ui({ date: L.add(date, -7) })}><Icon n="chevron-left" /></button>
          <button type="button" onClick={() => app.ui({ date: T })}>{L.nice(days[0])} – {L.nice(days[6])}</button>
          <button type="button" aria-label="Следующая неделя" disabled={days[6] >= T} onClick={() => app.ui({ date: L.add(date, 7) })}><Icon n="chevron-right" /></button>
        </div>
      </div>
      {habits.length > 0 && (
        <section className="card">
          <table className="ht7">
            <thead><tr><th scope="col">Привычка</th>{days.map((d, i) => <th scope="col" key={d} data-today={d === T || undefined}>{L.D2[i]}</th>)}</tr></thead>
            <tbody>
              {habits.map((h) => (
                <tr key={h.id} style={{ "--c": h.color }}>
                  <th scope="row"><Dot c={h.color} />{h.name}</th>
                  {days.map((d) => {
                    const v = L.valueOf(docs, h.id, d), on = v >= h.target;
                    return (
                      <td key={d}>
                        <button type="button" className="cell" disabled={d > T} data-off={!L.planned(h, d) || undefined} aria-pressed={on}
                          aria-label={`${h.name}, ${L.nice(d)}: ${h.target > 1 ? `${v} из ${h.target}` : on ? "сделано" : "нет"}`}
                          style={{ "--p": `${Math.min(v / h.target, 1) * 100}%` }}
                          onClick={() => app.setHabit(h, d, on ? 0 : v + 1)}>
                          {on ? <Icon n="check" /> : h.target > 1 && v > 0 ? v : ""}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      <div className="hc">
        {habits.map((h) => {
          const cells = Array.from({ length: 35 }, (_, i) => L.add(from, i));
          const plan = cells.filter((d) => d <= T && L.planned(h, d) && (!h.since || h.since <= d));
          const done = cells.filter((d) => L.valueOf(docs, h.id, d) >= h.target).length;
          return (
            <section key={h.id} className="card" style={{ "--c": h.color }}>
              <div className="ct"><h2><Dot c={h.color} />{h.name}</h2><button type="button" className="icn" aria-label={`Изменить: ${h.name}`} onClick={() => app.ui({ habit: h })}><Icon n="pencil" /></button></div>
              <div className="heat">{cells.map((d) => <i key={d} title={L.nice(d)} data-f={d > T || undefined} style={{ "--p": Math.min(L.valueOf(docs, h.id, d) / h.target, 1) }} />)}</div>
              <p className="mut">{done} {L.plural(done, "раз", "раза", "раз")} за 5 недель, планировали {plan.length}</p>
            </section>
          );
        })}
        <button type="button" className="newh" onClick={() => app.ui({ habit: { name: "", color: COLORS[habits.length % 6], days: [1, 2, 3, 4, 5, 6, 7], target: 1, unit: "" } })}><Icon n="plus" />Новая привычка</button>
      </div>
    </>
  );
}

/* ───────── Зал и вес ───────── */
function Gym({ app }) {
  const { docs, workouts } = app, T = L.today();
  const cur = workouts.find((w) => w.date === T);
  const past = workouts.filter((w) => w.done && w.date <= T && w !== cur).sort((a, b) => (a.date < b.date ? 1 : -1));
  const prevOf = (ex) => past.flatMap((w) => w.items).find((i) => i.ex === ex);
  const best = (i) => Math.max(0, ...i.sets.map((s) => +s || 0));
  const goalOf = (ex) => L.GYM_GOALS.find((g) => g.ex === ex && !L.skillDone(docs, g.skill)[g.i]);
  const save = (w) => app.put(`workout-${w.id}`, (({ id, ...x }) => x)(w));
  const begin = () => app.put(`workout-${L.uid()}`, { date: T, name: "Тренировка", done: false, items: (past[0]?.items ?? [{ ex: "Подтягивания" }]).map((i) => ({ ex: i.ex, sets: ["", "", ""] })) });
  const [ex, setEx] = useState("");
  const item = (k, patch) => save({ ...cur, items: cur.items.map((x, j) => (j === k ? { ...x, ...patch } : x)) });
  return (
    <>
      <div className="vh"><h1>Зал и вес</h1></div>
      <div className="gg">
        <section className="card gym">
          <div className="ct"><h2>Эта неделя</h2><label className="goal">Цель<input id="goal" type="number" min="1" max="7" value={docs.meta.goal} onChange={(e) => app.put("meta", { ...docs.meta, goal: Math.min(7, Math.max(1, +e.target.value || 1)) })} /></label></div>
          <div className="wn"><b>{app.weekWorkouts}</b>из {docs.meta.goal}</div>
          <div className="wdots">{L.weekOf(T).map((d, i) => <span key={d} data-on={workouts.some((w) => w.date === d && w.done) || undefined} data-today={d === T || undefined}>{L.D2[i]}</span>)}</div>
        </section>
        <Weight app={app} />
      </div>
      <div className="gg two">
        <section className="card">
          {!cur ? (
            <div className="start"><h2>Сегодня тренировки ещё нет</h2><p className="mut">Возьмём упражнения из прошлого раза, останется вписать повторения.</p><button type="button" className="btn" onClick={begin}>Начать тренировку</button></div>
          ) : (
            <>
              <div className="ct"><h2>{cur.done ? "Тренировка записана" : "Тренировка сегодня"}</h2><span>повторения по подходам</span></div>
              <ul className="exs">
                {cur.items.map((x, k) => {
                  const p = prevOf(x.ex), g = goalOf(x.ex);
                  return (
                    <li key={x.ex}>
                      <div><b>{x.ex}</b><span>{p ? `В прошлый раз ${p.sets.filter(Boolean).join(", ")}` : "Первый раз"}{g ? `. Цель навыка: ${g.reps}` : ""}</span></div>
                      <div className="sets">
                        {x.sets.map((s, j) => <input key={j} id={`set-${k}-${j}`} inputMode="numeric" aria-label={`${x.ex}, подход ${j + 1}`} value={s} placeholder={p?.sets[j] || "–"} data-up={+s > best(p ?? { sets: [] }) || undefined} onChange={(e) => item(k, { sets: x.sets.map((y, q) => (q === j ? e.target.value.replace(/\D/g, "").slice(0, 3) : y)) })} />)}
                        <button type="button" className="icn" aria-label="Ещё подход" onClick={() => item(k, { sets: [...x.sets, ""] })}><Icon n="plus" /></button>
                        <button type="button" className="icn" aria-label={`Убрать: ${x.ex}`} onClick={() => save({ ...cur, items: cur.items.filter((_, j) => j !== k) })}><Icon n="x" /></button>
                      </div>
                    </li>
                  );
                })}
              </ul>
              <form className="adx" onSubmit={(e) => { e.preventDefault(); const n = ex.trim(); if (n && !cur.items.some((i) => i.ex === n)) { save({ ...cur, items: [...cur.items, { ex: n, sets: ["", "", ""] }] }); setEx(""); } }}>
                <input id="ex" aria-label="Новое упражнение" placeholder="Добавить упражнение" value={ex} onChange={(e) => setEx(e.target.value)} />
                {ex.trim() && <button type="submit" className="btn dark">Добавить</button>}
              </form>
              {cur.done ? <button type="button" className="btn soft" onClick={() => save({ ...cur, done: false })}>Исправить</button>
                : <button type="button" className="btn" disabled={!cur.items.some((i) => i.sets.some(Boolean))} onClick={() => app.finish(cur)}>Закончить тренировку</button>}
            </>
          )}
        </section>
        <section className="card">
          <div className="ct"><h2>Прошлые</h2></div>
          <ul className="log">{past.slice(0, 6).map((w) => (
            <li key={w.id}><b>{L.D2[L.dow(w.date) - 1]}, {L.nice(w.date)}</b><span>{w.items.map((i) => `${i.ex} ${i.sets.filter(Boolean).join("/")}`).join(", ")}</span></li>
          ))}</ul>
          {!past.length && <p className="mut">Здесь появятся законченные тренировки.</p>}
        </section>
      </div>
    </>
  );
}

function Weight({ app }) {
  const T = L.today(), kg = (d) => app.docs[`day-${d}`]?.kg ?? null;
  const [text, setText] = useState(kg(T) ? String(kg(T)).replace(".", ",") : "");
  const avg = (d) => { const v = Array.from({ length: 7 }, (_, i) => kg(L.add(d, -i))).filter(Boolean); return v.length ? v.reduce((a, b) => a + b) / v.length : null; };
  const days = Array.from({ length: 42 }, (_, i) => L.add(T, i - 41));
  const vals = days.map(kg).filter(Boolean), lo = Math.min(...vals) - 0.4, hi = Math.max(...vals) + 0.4;
  const y = (v) => `${((v - lo) / (hi - lo)) * 100}%`;
  const cur = avg(T), old = avg(L.add(T, -28));
  const f = (v) => v.toFixed(1).replace(".", ",");
  const val = parseFloat(text.replace(",", ".")), good = val >= 20 && val <= 400;
  return (
    <section className="card wt">
      <div className="wl">
        <h2>Вес</h2>
        <div className="kg">{cur ? <><b>{f(cur)}</b>кг</> : <b>–</b>}</div>
        <p className="mut">среднее за 7 дней{cur && old ? `, ${cur < old ? "минус" : "плюс"} ${f(Math.abs(cur - old))} за 4 недели` : ""}</p>
        <form onSubmit={(e) => { e.preventDefault(); if (good) app.setDay(T, { kg: Math.round(val * 10) / 10 }); }}>
          <input id="kg" inputMode="decimal" aria-label="Вес сегодня, кг" placeholder="Сегодня, кг" value={text} onChange={(e) => setText(e.target.value)} />
          <button type="submit" className="btn dark" disabled={!good || Math.round(val * 10) / 10 === kg(T)}>{kg(T) ? "Обновить" : "Записать"}</button>
        </form>
      </div>
      {vals.length > 1 && (
        <div className="plot" role="img" aria-label={`Вес за 6 недель: от ${f(Math.min(...vals))} до ${f(Math.max(...vals))} кг`}>
          <span style={{ bottom: y(Math.max(...vals)) }}>{f(Math.max(...vals))}</span><span style={{ bottom: y(Math.min(...vals)) }}>{f(Math.min(...vals))}</span>
          <div>{days.map((d, i) => <i key={d} style={{ left: `${(i / 41) * 100}%` }}>{kg(d) && <em style={{ bottom: y(kg(d)) }} title={`${L.nice(d)}: ${f(kg(d))} кг`} />}{avg(d) && <u style={{ bottom: y(avg(d)) }} />}</i>)}</div>
        </div>
      )}
    </section>
  );
}

/* ───────── Дерево ───────── */
function Tree({ app, treeId, skillId }) {
  const tree = L.TREES.find((t) => t.id === treeId) ?? L.TREES[0];
  const { position } = useMemo(() => layoutTree(tree.skills), [tree]);
  const X = 0.7, Y = 1.05, W = 162;
  const at = (id) => ({ x: position.get(id).x * X + W / 2, y: position.get(id).y * Y });
  const w = Math.max(...tree.skills.map((s) => at(s.id).x)) + W / 2, h = Math.max(...tree.skills.map((s) => at(s.id).y)) + 124;
  const color = L.DIRS[L.TREE_DIR[tree.id]].color;
  const cur = L.SKILLS.get(tree.skills.some((s) => s.id === skillId) ? skillId : tree.skills.find((s) => L.skillStatus(app.docs, s.id) === "started")?.id ?? tree.skills[0].id);
  const status = L.skillStatus(app.docs, cur.id), done = L.skillDone(app.docs, cur.id);
  const clean = (s) => s.replace(/\u00AD/g, "");
  const box = useRef(null);
  useEffect(() => { const b = box.current; b.scrollLeft = at(cur.id).x - b.clientWidth / 2 + 14; }, [tree.id]);
  return (
    <>
      <div className="vh"><h1>Дерево</h1>
        <div className="seg">{L.TREES.map((t) => <button type="button" key={t.id} aria-pressed={t.id === tree.id} onClick={() => app.ui({ tree: t.id, skill: null })}>{t.name}</button>)}</div>
      </div>
      <div className="tw" style={{ "--c": color }}>
        <section className="card tc" ref={box}><div className="tb" style={{ width: w, height: h }}>
          {tree.skills.flatMap((s) => s.requires.map((r) => {
            const a = at(r), b = at(s.id), lit = L.learned(app.docs, r), mid = b.y - 24, left = Math.min(a.x, b.x);
            return [
              <i key={r + s.id + 1} className="e" data-lit={lit || undefined} style={{ left: a.x, top: a.y + 34, height: mid - a.y - 34 }} />,
              <i key={r + s.id + 2} className={`e ${a.x === b.x ? "" : b.x > a.x ? "r" : "l"}`} data-lit={lit || undefined} style={{ left, top: mid, width: Math.abs(a.x - b.x) + 2, height: 24 }} />,
            ];
          }))}
          {tree.skills.map((s) => {
            const st = L.skillStatus(app.docs, s.id), d = L.skillDone(app.docs, s.id), p = at(s.id);
            return (
              <button type="button" key={s.id} className="nd" data-st={st} aria-pressed={s.id === cur.id} style={{ left: p.x - W / 2, top: p.y, width: W, "--p": `${(d.filter(Boolean).length / d.length) * 100}%` }}
                aria-label={`${clean(s.name)}, шаги: ${d.filter(Boolean).length} из ${d.length}${st === "locked" ? ", закрыт" : ""}`} onClick={() => app.ui({ skill: s.id })}>
                <i><Icon n={st === "learned" ? "check" : st === "locked" ? "lock" : s.icon} /></i><span>{clean(s.name)}</span>
              </button>
            );
          })}
        </div></section>
        <section className="card sp">
          <h2>{clean(cur.name)}</h2><p className="mut">{cur.note}</p>
          {status === "locked" && <p className="lock"><Icon n="lock" />Сначала: {cur.requires.filter((r) => !L.learned(app.docs, r)).map((r) => clean(L.SKILLS.get(r).name)).join(", ")}</p>}
          <ul className="steps">
            {cur.steps.map((s, i) => {
              const plan = app.tasks.find((t) => t.step?.skill === cur.id && t.step.i === i && !t.done);
              return (
                <li key={s} className={done[i] ? "ok" : ""}>
                  <Check on={done[i]} color={color} label={s} onClick={() => app.setStep(cur.id, i, !done[i])} />
                  <div><b>{s}</b>
                    {!done[i] && (plan ? <span>В плане: {plan.date ? `${L.D2[L.dow(plan.date) - 1]}, ${L.nice(plan.date)}` : "без даты"}</span>
                      : <button type="button" onClick={() => app.ui({ edit: { title: s, date: L.today(), time: null, dir: L.TREE_DIR[tree.id], step: { skill: cur.id, i } } })}><Icon n="calendar" />В план</button>)}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </>
  );
}

/* ───────── Год ───────── */
function Year({ app, year, only }) {
  const T = L.today(), ys = [L.parse(T).getFullYear(), L.parse(T).getFullYear() + 1];
  const h = app.habits.find((x) => x.id === only);
  // На телефоне месяцы идут столбиком: сразу показываем текущий
  useEffect(() => { if (matchMedia("(max-width: 640px)").matches) document.querySelector(".mo:has([data-td])")?.scrollIntoView({ block: "center" }); }, [year]);
  const train = new Set(app.workouts.filter((w) => w.done).map((w) => w.date));
  return (
    <>
      <div className="yh"><div className="num">{year}</div>
        <div className="seg">{ys.map((y) => <button type="button" key={y} aria-pressed={y === year} onClick={() => app.ui({ year: y })}>{y}</button>)}</div>
      </div>
      <div className="chips" role="group" aria-label="Что показать">
        <button type="button" aria-pressed={!h} onClick={() => app.ui({ only: null })}>Весь день</button>
        {app.habits.map((x) => <button type="button" key={x.id} aria-pressed={x.id === only} style={{ "--c": x.color }} onClick={() => app.ui({ only: x.id })}><Dot c={x.color} />{x.name}</button>)}
      </div>
      <p className="mut">Чем темнее день, тем больше сделано. Точка отмечает тренировку, нажатие открывает день.</p>
      <div className="ys" style={{ "--c": h?.color ?? "var(--accent)" }}>
        {L.MONTH.map((m, k) => {
          const first = `${year}-${String(k + 1).padStart(2, "0")}-01`, n = new Date(year, k + 1, 0).getDate();
          return (
            <section key={m} className="card mo"><h2>{m}</h2><div className="dg">
              {L.D2.map((d) => <small key={d}>{d}</small>)}
              {Array.from({ length: n }, (_, i) => {
                const d = L.add(first, i), s = d <= T ? L.score(app.docs, app.habits, app.tasks, d, only) : null;
                return <button type="button" key={d} data-td={d === T || undefined} data-iv={d === app.docs.meta.interview || undefined} data-g={train.has(d) || undefined} data-dk={s > 0.6 || undefined}
                  aria-label={`${L.nice(d)}${s === null ? "" : `, сделано ${Math.round(s * 100)}%`}${d === app.docs.meta.interview ? ", собеседование" : ""}`}
                  style={{ gridColumn: i ? undefined : L.dow(d), "--s": s === null ? 0 : 0.08 + s * 0.92 }} onClick={() => app.ui({ view: "today", date: d })}>{i + 1}</button>;
              })}
            </div></section>
          );
        })}
      </div>
    </>
  );
}

/* ───────── Окна ───────── */
function Dialog({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => { ref.current.showModal(); }, []);
  return <dialog ref={ref} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => e.target === ref.current && onClose()}><div className="dlg"><div className="ct"><h2>{title}</h2><button type="button" className="icn" aria-label="Закрыть" onClick={onClose}><Icon n="x" /></button></div>{children}</div></dialog>;
}

function EditTask({ app, t }) {
  const set = (p) => app.ui({ edit: { ...t, ...p } });
  const close = () => app.ui({ edit: null });
  const step = t.step && L.SKILLS.get(t.step.skill);
  return (
    <Dialog title={t.id ? "Дело" : "Новое дело"} onClose={close}>
      <form onSubmit={(e) => { e.preventDefault(); if (!t.title.trim()) return; const x = { ...t, title: t.title.trim() }; t.id ? app.saveTask(x) : app.addTask(x); close(); }}>
        <label>Что сделать<input id="t-title" autoFocus value={t.title} onChange={(e) => set({ title: e.target.value })} /></label>
        {step && <p className="mut">Закроет шаг навыка «{step.name.replace(/\u00AD/g, "")}».</p>}
        <div className="two">
          <label>День<input id="t-date" type="date" value={t.date ?? ""} onChange={(e) => set({ date: e.target.value || null, ...(e.target.value ? {} : { time: null }) })} /></label>
          <label>Время<input id="t-time" type="time" disabled={!t.date} value={t.time ?? ""} onChange={(e) => set({ time: e.target.value || null })} /></label>
        </div>
        <fieldset><legend>Направление</legend><div className="chips">{Object.entries(L.DIRS).map(([k, d]) => <button type="button" key={k} aria-pressed={t.dir === k} style={{ "--c": d.color }} onClick={() => set({ dir: k })}><Dot c={d.color} />{d.name}</button>)}</div></fieldset>
        <label className="sw"><input type="checkbox" checked={!!t.main} disabled={!t.date} onChange={(e) => set({ main: e.target.checked })} />Главное дело этого дня</label>
        <div className="acts"><button type="submit" className="btn" disabled={!t.title.trim()}>{t.id ? "Сохранить" : "Добавить"}</button>{t.id && <button type="button" className="btn soft" onClick={() => { app.remove(`task-${t.id}`, `Дело «${t.title}» удалено`); close(); }}>Удалить</button>}</div>
      </form>
    </Dialog>
  );
}

function EditHabit({ app, h }) {
  const set = (p) => app.ui({ habit: { ...h, ...p } });
  const close = () => app.ui({ habit: null });
  const target = Math.max(1, +h.target || 1), ok = h.name.trim() && h.days.length;
  return (
    <Dialog title={h.id ? "Привычка" : "Новая привычка"} onClose={close}>
      <form onSubmit={(e) => { e.preventDefault(); if (!ok) return; const { id, ...b } = h; app.put(`habit-${id ?? L.uid()}`, { ...b, name: h.name.trim(), target, unit: h.unit || null, pos: h.pos ?? app.habits.length, since: h.since ?? L.today() }); close(); }}>
        <label>Название<input id="h-name" autoFocus value={h.name} placeholder="Например, растяжка" onChange={(e) => set({ name: e.target.value })} /></label>
        <div className="two">
          <label>Сколько раз в день<input id="h-target" type="number" min="1" max="99" value={h.target} onChange={(e) => set({ target: e.target.value })} /></label>
          <label>Чего<input id="h-unit" value={h.unit ?? ""} disabled={target < 2} placeholder="стаканов" onChange={(e) => set({ unit: e.target.value })} /></label>
        </div>
        <fieldset><legend>Дни</legend><div className="wdots pick">{L.D2.map((d, i) => <button type="button" key={d} aria-pressed={h.days.includes(i + 1)} onClick={() => set({ days: h.days.includes(i + 1) ? h.days.filter((x) => x !== i + 1) : [...h.days, i + 1].sort() })}>{d}</button>)}</div></fieldset>
        <fieldset><legend>Цвет</legend><div className="cols">{COLORS.map((c, i) => <button type="button" key={c} aria-label={`Цвет ${i + 1}`} aria-pressed={h.color === c} style={{ background: c }} onClick={() => set({ color: c })} />)}</div></fieldset>
        <div className="acts"><button type="submit" className="btn" disabled={!ok}>{h.id ? "Сохранить" : "Добавить"}</button>{h.id && <button type="button" className="btn soft" onClick={() => { app.remove(`habit-${h.id}`, `Привычка «${h.name}» удалена`); close(); }}>Удалить</button>}</div>
      </form>
    </Dialog>
  );
}

/* ───────── Приложение ───────── */
export function App({ saved }) {
  const [docs, setDocs] = useState(null);
  const [kind, setKind] = useState("local");
  const [slow, setSlow] = useState(false);
  const [failed, setFailed] = useState(false);
  const [toast, setToast] = useState(null);
  const [ui, setUi] = useState(() => ({ view: "today", date: L.today(), quick: "", edit: null, habit: null, tree: "algorithms", skill: null, year: L.parse(L.today()).getFullYear(), only: null, ...saved }));
  const store = useRef(null), conn = useRef(null), now = useRef(null);
  App.view = ui;

  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 10000);
    conn.current = connect((d, s) => { store.current = s; now.current = d; setKind(s.kind); setDocs(d); }, () => setFailed(true));
    return () => { clearTimeout(t); conn.current.stop(); };
  }, []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 7000); return () => clearTimeout(t); }, [toast]);
  const patch = (p) => setUi((u) => ({ ...u, ...p }));

  if (!docs) return (
    <main className="load"><p className="hand">{slow ? "Данные пока не загрузились" : "Открываю планер"}</p>
      {slow && <><p>Можно подождать ещё или посмотреть пример. Отметки в нём останутся только в этом браузере.</p><button type="button" className="btn" onClick={() => conn.current.goLocal()}>Открыть пример</button></>}</main>
  );

  const commit = (next) => {
    now.current = next; setDocs(next);
    store.current.save(next).then(() => setFailed(false), () => setFailed(true));
  };
  const D = () => now.current;
  const habits = L.habitsOf(docs), tasks = L.pick(docs, "task-"), workouts = L.pick(docs, "workout-");
  const say = (text, before) => setToast({ text, undo: before && (() => { commit(before); setToast(null); }) });
  const week = L.weekOf(L.today());

  /* Главная связь прототипа: дело, шаг навыка, привычка и тренировка закрывают друг друга */
  const withStep = (next, skill, i, on) => ({ ...next, [`skill-${skill}`]: { done: L.skillDone(next, skill).map((v, k) => (k === i ? on : v)) } });
  const opened = (a, b) => [...L.SKILLS.keys()].filter((id) => L.skillStatus(a, id) === "locked" && L.skillStatus(b, id) === "open").map((id) => L.SKILLS.get(id).name.replace(/\u00AD/g, ""));
  const finishSay = (before, next, base) => { const o = opened(before, next); if (o.length || base) say([base, o.length && `Открылось: ${o.join(", ")}`].filter(Boolean).join(". ")); };
  const bodyOf = ({ id, ...b }) => b;

  const app = {
    docs, habits, tasks, workouts, ui: patch,
    weekWorkouts: week.filter((d) => workouts.some((w) => w.done && w.date === d)).length,
    put: (key, body) => commit({ ...D(), [key]: body }),
    remove: (key, text) => { const before = D(), next = { ...before }; delete next[key]; commit(next); say(text, before); },
    saveTask: ({ id, ...b }) => {
      const next = { ...D(), [`task-${id}`]: b };
      if (b.main) for (const t of L.pick(next, "task-")) if (t.id !== id && t.main && t.date === b.date) next[`task-${t.id}`] = { ...bodyOf(t), main: false };
      commit(next);
    },
    addTask: (t) => { app.saveTask({ done: false, ...t, id: L.uid() }); if (t.date !== ui.date || ui.view !== "today") say(`Добавлено: ${t.title}${t.date ? `, ${L.nice(t.date)}` : ", без даты"}`); },
    toggleTask: (t) => {
      const before = D(); let next = { ...before, [`task-${t.id}`]: { ...bodyOf(t), done: !t.done } };
      if (t.step) next = withStep(next, t.step.skill, t.step.i, !t.done);
      commit(next); if (!t.done) finishSay(before, next);
    },
    setStep: (skill, i, on) => {
      const before = D(); let next = withStep(before, skill, i, on);
      for (const t of L.pick(next, "task-")) if (t.step?.skill === skill && t.step.i === i) next = { ...next, [`task-${t.id}`]: { ...bodyOf(t), done: on } };
      commit(next); if (on) finishSay(before, next);
    },
    setDay: (date, p) => { const d = D(), k = `day-${date}`; commit({ ...d, [k]: { v: {}, kg: null, ...d[k], ...p } }); },
    setHabit: (h, date, v) => { const d = D()[`day-${date}`]; app.setDay(date, { v: { ...d?.v, [h.id]: Math.max(0, v) } }); },
    finish: (w) => {
      const before = D(), day = `day-${w.date}`, items = w.items.map((i) => ({ ...i, sets: i.sets.filter(Boolean).map(Number) })).filter((i) => i.sets.length);
      let next = { ...before, [`workout-${w.id}`]: { ...bodyOf(w), items, done: true } };
      if (next["habit-gym"]) next[day] = { kg: null, ...next[day], v: { ...next[day]?.v, gym: 1 } };
      let closed = 0;
      for (const i of items) for (const g of L.GYM_GOALS) if (g.ex === i.ex && Math.max(...i.sets) >= g.reps && !L.skillDone(next, g.skill)[g.i]) { next = withStep(next, g.skill, g.i, true); closed++; }
      for (const t of L.pick(next, "task-")) {
        if (t.done || t.dir !== "gym") continue;
        // дело без шага закрывает сам факт тренировки, дело со шагом — только результат
        if (t.date === w.date && !t.step || t.step && L.skillDone(next, t.step.skill)[t.step.i]) next = { ...next, [`task-${t.id}`]: { ...bodyOf(t), done: true } };
      }
      commit(next);
      finishSay(before, next, `Тренировка записана${closed ? `, закрыто шагов навыков: ${closed}` : ""}`);
    },
  };
  const accent = ACCENTS[docs.meta.accent] ?? ACCENTS.brick;
  const reset = () => { const before = D(); commit(L.blank(before)); setToast({ text: "Дела и отметки убраны, привычки и дерево остались", undo: () => { commit(before); setToast(null); } }); };

  return (
    <div className="app" style={{ "--accent": accent[1] }}>
      <header className="bar">
        <nav aria-label="Разделы">{VIEWS.map(([k, i, t]) => <button type="button" key={k} aria-current={ui.view === k ? "page" : undefined} onClick={() => patch({ view: k, ...(k === "today" ? { date: L.today() } : {}) })}><Icon n={i} />{t}</button>)}</nav>
        <QuickAdd app={app} value={ui.quick} />
        <div className="cols" role="group" aria-label="Цвет планера">{Object.entries(ACCENTS).map(([k, [n, c]]) => <button type="button" key={k} title={n} aria-label={n} aria-pressed={(docs.meta.accent ?? "brick") === k} style={{ background: c }} onClick={() => app.put("meta", { ...docs.meta, accent: k })} />)}</div>
      </header>
      {failed ? <div className="info" role="alert">Последние изменения не сохранились.<button type="button" onClick={() => commit(D())}>Повторить</button></div>
        : docs.meta.demo ? <div className="info">Это пример, данные вымышлены.<button type="button" onClick={reset}>Начать с чистого</button><button type="button" onClick={() => app.put("meta", { ...docs.meta, demo: false })}>Скрыть</button></div>
        : kind === "local" && <div className="info">Отметки сохраняются только в этом браузере.</div>}
      <main key={ui.view}>
        {ui.view === "today" && <Today app={app} date={ui.date} />}
        {ui.view === "week" && <Week app={app} date={ui.date} />}
        {ui.view === "habits" && <Habits app={app} date={ui.date > L.today() ? L.today() : ui.date} />}
        {ui.view === "gym" && <Gym app={app} />}
        {ui.view === "tree" && <Tree app={app} treeId={ui.tree} skillId={ui.skill} />}
        {ui.view === "year" && <Year app={app} year={ui.year} only={ui.only} />}
      </main>
      <div className="toast" role="status">{toast && <p>{toast.text}{toast.undo && <button type="button" onClick={toast.undo}>Вернуть</button>}</p>}</div>
      {ui.edit && <EditTask app={app} t={ui.edit} />}
      {ui.habit && <EditHabit app={app} h={ui.habit} />}
    </div>
  );
}
