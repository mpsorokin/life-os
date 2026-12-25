// IndexedDB: room for what grows (the history of changes) and for whole copies of
// the planner. It is apart from storage.ts, so it never takes space from the plan.
const STORES = {
  history: { keyPath: 'id' }, // changes of the plan
  copies: undefined, // the planner before and after a restore
};
type StoreName = keyof typeof STORES;

let opened: Promise<IDBDatabase> | undefined;

const open = () =>
  (opened ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('life-os', 1);
    request.onupgradeneeded = () => {
      for (const [name, options] of Object.entries(STORES))
        request.result.createObjectStore(name, options);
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
  work: (
    store: (name: StoreName) => IDBObjectStore,
  ) => IDBRequest<T> | undefined,
): Promise<T | undefined> {
  const database = await open();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(
      Object.keys(STORES) as StoreName[],
      mode,
    );
    const fail = () =>
      reject(transaction.error ?? new Error('The database did not answer'));
    transaction.onabort = fail;
    transaction.onerror = fail;
    const request = work((name) => transaction.objectStore(name));
    transaction.oncomplete = () => resolve(request?.result);
  });
}
