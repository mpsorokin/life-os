import { demoTrees } from "./skills.js";

/* ── Даты: всегда локальные, строкой YYYY-MM-DD ── */
const pad = (n) => String(n).padStart(2, "0");
export const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
export const today = () => iso(new Date());
export const add = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
export const dow = (s) => (parse(s).getDay() + 6) % 7 + 1; // 1 = понедельник
export const weekOf = (s) => Array.from({ length: 7 }, (_, i) => add(s, 1 - dow(s) + i));
export const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
export const D2 = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
export const DAY = ["Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота", "Воскресенье"];
export const MONTH = ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"];
const OF = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
export const nice = (s) => `${parse(s).getDate()} ${OF[parse(s).getMonth()]}`;
export const plural = (n, one, few, many) =>
  n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many;
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const mins = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };

/* ── Направления: один цвет везде ── */
export const DIRS = {
  alg: { name: "Алгоритмы", color: "var(--accent)" },
  front: { name: "Фронтенд", color: "#a8701a" },
  gym: { name: "Зал", color: "#22604f" },
  life: { name: "Личное", color: "#75628f" },
};
export const TREE_DIR = { algorithms: "alg", frontend: "front", strength: "gym" };
export const TREES = demoTrees;
export const SKILLS = new Map(demoTrees.flatMap((t) => t.skills.map((s) => [s.id, { ...s, tree: t.id, steps: s.steps.map((x) => x.text ?? x) }])));

/* Результат в зале, который закрывает шаг навыка */
export const GYM_GOALS = [
  { ex: "Подтягивания", reps: 5, skill: "pullups", i: 0 }, { ex: "Подтягивания", reps: 10, skill: "pullups", i: 1 },
  { ex: "Брусья", reps: 8, skill: "dips", i: 0 }, { ex: "Брусья", reps: 15, skill: "dips", i: 1 },
  { ex: "Отжимания", reps: 20, skill: "pushups", i: 0 }, { ex: "Отжимания", reps: 30, skill: "pushups", i: 1 },
  { ex: "Приседания", reps: 30, skill: "squats", i: 0 }, { ex: "Приседания", reps: 50, skill: "squats", i: 1 },
];

/* ── Быстрый ввод: «зал вт 19:00», «созвон завтра в 11» ── */
const DOWS = [["пн", "понедельник"], ["вт", "вторник"], ["ср", "среда", "среду"], ["чт", "четверг"], ["пт", "пятница", "пятницу"], ["сб", "суббота", "субботу"], ["вс", "воскресенье"]];
export function parseQuick(text, base = today()) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const out = { date: null, time: null };
  const keep = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i].toLowerCase().replace(/[.,]$/, "");
    const next = words[i + 1]?.toLowerCase().replace(/[.,]$/, "");
    const dayAt = (x) => {
      if (x === "сегодня") return base;
      if (x === "завтра") return add(base, 1);
      if (x === "послезавтра") return add(base, 2);
      const k = DOWS.findIndex((names) => names.includes(x));
      return k < 0 ? null : add(base, (k + 1 - dow(base) + 7) % 7);
    };
    const clock = (x) => { const m = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(x ?? ""); return m && `${pad(m[1])}:${m[2]}`; };
    if (!out.date && dayAt(w)) { out.date = dayAt(w); continue; }
    if (!out.date && (w === "в" || w === "во") && next && dayAt(next)) { out.date = dayAt(next); i++; continue; }
    if (!out.time && clock(w)) { out.time = clock(w); continue; }
    if (!out.time && w === "в" && next && (clock(next) || /^([01]?\d|2[0-3])$/.test(next))) { out.time = clock(next) ?? `${pad(next)}:00`; i++; continue; }
    keep.push(words[i]);
  }
  if (out.time && !out.date) out.date = base;
  const title = keep.join(" ");
  const low = title.toLowerCase();
  const dir = /(^|\s)(зал|трениров|турник|пробежк)/.test(low) ? "gym" : /задач|leetcode|алгоритм/.test(low) ? "alg" : /react|css|typescript|верст|фронт/.test(low) ? "front" : "life";
  return { ...out, title: title ? title[0].toUpperCase() + title.slice(1) : "", dir };
}

/* ── Выборки. Все данные лежат плоско: ключ документа -> тело ── */
export const pick = (docs, prefix) =>
  Object.entries(docs).filter(([k]) => k.startsWith(prefix)).map(([k, v]) => ({ id: k.slice(prefix.length), ...v }));
export const habitsOf = (docs) => pick(docs, "habit-").sort((a, b) => a.pos - b.pos);
export const valueOf = (docs, id, date) => docs[`day-${date}`]?.v?.[id] ?? 0;
export const planned = (habit, date) => habit.days.includes(dow(date));
export const byTime = (a, b) => (a.time ?? "99") < (b.time ?? "99") ? -1 : (a.time ?? "99") > (b.time ?? "99") ? 1 : a.title.localeCompare(b.title, "ru");
/** Доля выполненного за день: 0…1 или null, если на день ничего не было */
export function score(docs, habits, tasks, date, only) {
  const hs = habits.filter((h) => (!only || h.id === only) && planned(h, date) && (!h.since || h.since <= date));
  const ts = only ? [] : tasks.filter((t) => t.date === date);
  const total = hs.length + ts.length;
  if (!total) return null;
  return (hs.reduce((s, h) => s + Math.min(valueOf(docs, h.id, date) / h.target, 1), 0) + ts.filter((t) => t.done).length) / total;
}
export const skillDone = (docs, id) => docs[`skill-${id}`]?.done ?? SKILLS.get(id).steps.map(() => false);
export const learned = (docs, id) => skillDone(docs, id).every(Boolean);
export const skillStatus = (docs, id) => {
  if (learned(docs, id)) return "learned";
  if (skillDone(docs, id).some(Boolean)) return "started";
  return SKILLS.get(id).requires.every((r) => learned(docs, r)) ? "open" : "locked";
};
/** Что откроется, если закрыть все шаги, запланированные на день */
export function unlocks(docs, tasks) {
  const next = { ...docs };
  const open = tasks.filter((t) => t.step && !t.done);
  for (const t of open) {
    const done = [...skillDone(next, t.step.skill)]; done[t.step.i] = true;
    next[`skill-${t.step.skill}`] = { done };
  }
  return [...new Set(open.map((t) => t.step.skill))].filter((id) => learned(next, id)).map((id) => ({
    id,
    opens: [...SKILLS.values()].filter((s) => s.requires.includes(id) && skillStatus(docs, s.id) === "locked" && skillStatus(next, s.id) === "open").map((s) => s.id),
  }));
}

/* ── Пример, чтобы экраны не были пустыми ── */
export function demo(T = today()) {
  const docs = { meta: { demo: true, accent: "brick", goal: 3, interview: add(T, 21) } };
  const rnd = (k) => { let h = 2166136261; for (const c of k) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
  const habits = [
    ["gym", "Зал", "#22604f", [2, 4, 6], 1, null], ["task", "Решить задачу", "#b8432b", [1, 2, 3, 4, 5], 1, null],
    ["water", "Вода", "#3f7fb5", [1, 2, 3, 4, 5, 6, 7], 8, "стаканов"], ["read", "Чтение 20 минут", "#a8701a", [1, 2, 3, 4, 5, 6, 7], 1, null],
    ["sleep", "Лечь до 23:30", "#75628f", [1, 2, 3, 4, 5, 6, 7], 1, null],
  ];
  const START = add(T, -80);
  habits.forEach(([id, name, color, days, target, unit], pos) => { docs[`habit-${id}`] = { name, color, days, target, unit, pos, since: START }; });
  for (let n = 80; n >= 0; n--) {
    const date = add(T, -n), v = {};
    for (const [id, , , days, target] of habits) {
      if (!days.includes(dow(date)) || (n === 0 && id !== "water" && id !== "task")) continue;
      const luck = rnd(id + date) + (80 - n) / 400;
      if (target > 1) v[id] = n === 0 ? 3 : Math.min(target, 3 + Math.floor(luck * 8));
      else if (n === 0 || luck > (id === "gym" ? 0.12 : 0.38)) v[id] = 1;
    }
    docs[`day-${date}`] = { v, kg: n < 45 && rnd("kg" + date) > 0.25 && n > 0 ? +(80.6 + n * 0.045 + rnd("w" + date) * 1.1).toFixed(1) : null };
    if (v.gym && n > 0 && n < 36) {
      const up = Math.floor((36 - n) / 9);
      docs[`workout-d${n}`] = { date, name: "Верх тела", done: true, items: [
        { ex: "Подтягивания", sets: [5 + up, 5 + up, 4 + up] }, { ex: "Брусья", sets: [8 + up, 7 + up, 6 + up] }, { ex: "Отжимания", sets: [30, 26 + up, 22 + up] }] };
    }
  }
  for (const t of demoTrees) for (const s of t.skills) docs[`skill-${s.id}`] = { done: s.steps.map((x) => !!x.done) };
  const task = (id, off, time, title, dir, extra = {}) => { docs[`task-${id}`] = { title, date: off === null ? null : add(T, off), time, dir, done: false, ...extra }; };
  task("a", 0, "09:00", "Повторить замыкания и this", "front", { done: true });
  task("b", 0, "12:30", "Решить 3 задачи на префиксные суммы", "alg", { step: { skill: "arrays", i: 1 }, main: true });
  task("c", 0, "16:00", "Написать обобщённую функцию с ограничением", "front", { step: { skill: "ts", i: 1 } });
  task("d", 0, "19:00", "Тренировка: верх тела", "gym", { step: { skill: "pullups", i: 1 } });
  task("e", 0, null, "Забрать посылку", "life");
  task("f", 1, "11:00", "Созвон с рекрутером", "life");
  task("g", 1, null, "Нарисовать дерево вызовов для Фибоначчи", "alg", { step: { skill: "recursion", i: 0 } });
  task("h", 2, "12:00", "Тренировка", "gym");
  task("i", 3, null, "Пройти проект только с клавиатуры", "front", { step: { skill: "a11y", i: 0 } });
  task("j", -1, "10:00", "Решить 5 задач на проход", "alg", { done: true });
  task("k", -1, null, "Ответить на письма", "life", { done: true });
  task("l", -2, "19:00", "Тренировка", "gym", { done: true });
  task("m", -3, null, "Составить план на неделю", "life", { done: true });
  task("n", null, null, "Обновить резюме", "life");
  task("o", null, null, "Записаться к стоматологу", "life");
  return docs;
}
/** Чистый старт: привычки и дерево остаются, отметки, дела и тренировки уходят */
export function blank(docs) {
  const next = { meta: { ...docs.meta, demo: false, interview: null } };
  for (const [k, v] of Object.entries(docs)) {
    if (k.startsWith("habit-")) next[k] = { ...v, since: today() };
    if (k.startsWith("skill-")) next[k] = { done: v.done.map(() => false) };
  }
  return next;
}
