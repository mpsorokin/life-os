export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export const normalize = (trees) =>
  trees.map((tree) => ({
    ...tree,
    skills: tree.skills.map((s) => ({
      ...s,
      note: s.note ?? "",
      requires: s.requires ?? [],
      steps: s.steps.map((x) => (typeof x === "string" ? { text: x, done: false } : x)),
    })),
  }));

export const plain = (name) => name.replaceAll("\u00AD", "");
export const countDone = (skill) => skill.steps.filter((s) => s.done).length;
export const isLearned = (skill) => skill.steps.length > 0 && countDone(skill) === skill.steps.length;

/** locked | open | started | learned */
export function getStatus(skill, byId) {
  if (isLearned(skill)) return "learned";
  if (countDone(skill) > 0) return "started"; // начатое не закрываем, даже если основу сбросили
  const ready = skill.requires.every((id) => !byId.has(id) || isLearned(byId.get(id)));
  return ready ? "open" : "locked";
}

export const STATUS_TEXT = {
  locked: "Пока закрыт",
  open: "Можно начинать",
  started: "В процессе",
  learned: "Выучен",
};

/** Все навыки, которые прямо или косвенно растут из id. */
export function descendantsOf(id, skills) {
  const found = new Set();
  const queue = [id];
  while (queue.length) {
    const current = queue.pop();
    for (const s of skills) {
      if (s.requires.includes(current) && !found.has(s.id)) {
        found.add(s.id);
        queue.push(s.id);
      }
    }
  }
  return found;
}

/* Раскладка. Ярус — длина самой длинной цепочки требований под навыком.
   Родитель стоит по центру над теми, для кого он основной. */

export const NODE = { width: 204, height: 78 };
const STEP = { x: 232, y: 146 };

export function layoutTree(skills) {
  const byId = new Map(skills.map((s) => [s.id, s]));
  const tier = new Map();
  const tierOf = (id, path = new Set()) => {
    if (tier.has(id)) return tier.get(id);
    if (path.has(id)) return -1; // защита от циклов в данных
    path.add(id);
    const above = byId.get(id).requires.filter((r) => byId.has(r)).map((r) => tierOf(r, path));
    path.delete(id);
    const value = above.length ? Math.max(...above) + 1 : 0;
    tier.set(id, value);
    return value;
  };
  skills.forEach((s) => tierOf(s.id));

  const children = new Map([[null, []], ...skills.map((s) => [s.id, []])]);
  for (const s of skills) {
    const main = s.requires.find((r) => tier.get(r) === tier.get(s.id) - 1) ?? null;
    children.get(main).push(s.id);
  }

  const column = new Map();
  let next = 0;
  const place = (id) => {
    const kids = children.get(id);
    kids.forEach(place);
    column.set(id, kids.length ? (column.get(kids[0]) + column.get(kids.at(-1))) / 2 : next++);
  };
  place(null);

  const position = new Map(
    skills.map((s) => [s.id, s.pos ?? { x: column.get(s.id) * STEP.x, y: tier.get(s.id) * STEP.y }])
  );
  return { byId, position };
}

/** Свободное место под родителем, если карточки уже двигали руками. */
export function freeSpot(parentId, { position }) {
  const from = position.get(parentId) ?? { x: 0, y: -STEP.y };
  const spot = { x: from.x, y: from.y + STEP.y };
  const taken = () =>
    [...position.values()].some((p) => Math.abs(p.x - spot.x) < NODE.width + 12 && Math.abs(p.y - spot.y) < NODE.height + 12);
  while (taken()) spot.x += STEP.x;
  return spot;
}

/* Свой цвет у каждого дерева */
const ACCENTS = [["#ff4d94", "#3b8cff"], ["#a06bff", "#22d3ee"], ["#ffb02e", "#ff4d6d"], ["#34e0a1", "#3b8cff"], ["#ff7ad9", "#ffb02e"]];
const FIXED = { frontend: 0, algorithms: 1, strength: 2 };
export const accentOf = (id = "") =>
  ACCENTS[FIXED[id] ?? [...id].reduce((sum, c) => sum + c.charCodeAt(0), 0) % ACCENTS.length];
