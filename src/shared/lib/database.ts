// IndexedDB: the plan with the queue of its changes, what grows (the history of
// changes) and whole copies of the planner. Small settings are in storage.ts.
const STORES = [
  'plan', // the text of the plan, see planStore.ts of the planner
  'queue', // rows of the plan that have changed, to be sent once there is a sync
  'history', // changes of the plan
  'copies', // the planner before and after a restore
  'library', // public catalog and previously opened Markdown
] as const;
type StoreName = (typeof STORES)[number];
export type UseStore = (name: StoreName) => IDBObjectStore;

// One step for each version of the database. A step that was released never
// changes: what comes later is a new step at the end.
const UPGRADES: ((db: IDBDatabase, upgrade: IDBTransaction) => void)[] = [
  (db) => {
    db.createObjectStore('history', { keyPath: 'id' });
    db.createObjectStore('copies');
  },
  (_, upgrade) => {
    upgrade.objectStore('history').createIndex('at', 'at');
  },
  (db) => {
    db.createObjectStore('library');
  },
  (db) => {
    db.createObjectStore('plan');
    db.createObjectStore('queue', { keyPath: 'row' });
  },
];

let opened: Promise<IDBDatabase> | undefined;

const open = () =>
  (opened ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('life-os', UPGRADES.length);
    request.onupgradeneeded = ({ oldVersion }) => {
      const { result, transaction } = request;
      if (transaction)
        for (const step of UPGRADES.slice(oldVersion))
          step(result, transaction);
    };
    request.onsuccess = () => {
      const forget = () => {
        opened = undefined;
      };
      request.result.onclose = forget;
      // A newer version of the app in another tab
      request.result.onversionchange = () => {
        request.result.close();
        forget();
      };
      resolve(request.result);
    };
    request.onerror = () => {
      opened = undefined;
      reject(request.error ?? new Error('The database did not open'));
    };
  }));

// Does all of the work or none of it, and gives the result of the last request.
// Rejects if the browser has no database or no room.
export async function inDatabase<T = undefined>(
  mode: 'readonly' | 'readwrite',
  work: (use: UseStore) => IDBRequest<T> | undefined,
): Promise<T | undefined> {
  const database = await open();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORES, mode);
    const fail = () =>
      reject(transaction.error ?? new Error('The database did not answer'));
    transaction.onabort = fail;
    transaction.onerror = fail;
    const request = work((name) => transaction.objectStore(name));
    transaction.oncomplete = () => resolve(request?.result);
  });
}
