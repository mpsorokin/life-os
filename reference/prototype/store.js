import { demo } from "./lib.js";

/* Прототип хранит данные в самом артефакте: у каждого зрителя свои, data/users/<id>.
   В настоящем планере этот файл заменит Supabase. */
const KEY = "planner-proto";

function local() {
  return {
    kind: "local",
    read() { try { return JSON.parse(localStorage.getItem(KEY)) ?? demo(); } catch { return demo(); } },
    async save(docs) { localStorage.setItem(KEY, JSON.stringify(docs)); },
  };
}

/** Пишет по одному документу и только изменившиеся */
function remote(collection) {
  const stored = new Map();
  let wanted = null, running = null;
  async function flush() {
    while (wanted) {
      const target = wanted;
      wanted = null;
      for (const [id, body] of Object.entries(target)) {
        const json = JSON.stringify(body);
        if (stored.get(id) === json) continue;
        await collection.doc(id).set(JSON.parse(json));
        stored.set(id, json);
      }
      for (const id of [...stored.keys()]) if (!(id in target)) { await collection.doc(id).delete(); stored.delete(id); }
    }
  }
  return {
    kind: "db",
    save(docs) { wanted = docs; running ??= flush().finally(() => { running = null; }); return running; },
    subscribe(next, fail) {
      return collection.onSnapshot((snap) => {
        // Пустой ответ из кеша не значит, что в базе пусто
        if (snap.metadata.fromCache || snap.metadata.hasPendingWrites || running || wanted) return;
        stored.clear();
        for (const d of snap.docs) stored.set(d.id, JSON.stringify(d.data()));
        next(snap.docs.length ? Object.fromEntries(snap.docs.map((d) => [d.id, d.data()])) : demo());
      }, fail);
    },
  };
}

/** Подключает хранилище. onDocs получает документы сейчас и при правках с другого устройства. */
export function connect(onDocs, onError) {
  let active = null, stop;
  const goLocal = () => { if (!active) { active = local(); onDocs(active.read(), active); } };
  (async () => {
    const [db, user] = window.claude?.use ? await Promise.all([window.claude.use("db"), window.claude.use("user")]) : [];
    const id = db && user ? await user.id() : null;
    if (active) return;
    if (!id) return goLocal();
    const store = remote(db.collection(`data/users/${id}`));
    stop = store.subscribe((docs) => { if (!active || active === store) { active = store; onDocs(docs, store); } },
      () => (active ? onError() : goLocal()));
  })().catch(goLocal);
  return { goLocal, stop: () => stop?.() };
}
