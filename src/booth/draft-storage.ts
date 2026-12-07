import type { Details, Draft } from './store';

export type { Draft };

const DB_NAME = 'halves-drafts';
const STORE_NAME = 'drafts';
const DB_VERSION = 1;
const FRAME_COUNT = 4;

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () =>
      request.result.createObjectStore(STORE_NAME);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error('IndexedDB open failed'));
  });
}

function run<T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return openDatabase().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const request = action(
          db.transaction(STORE_NAME, mode).objectStore(STORE_NAME),
        );
        request.onsuccess = () => {
          db.close();
          resolve(request.result);
        };
        request.onerror = () => {
          db.close();
          reject(request.error ?? new Error('IndexedDB request failed'));
        };
      }),
  );
}

function isDetails(value: unknown): value is Details {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  return ['name', 'city', 'song'].every(
    (key) => typeof record[key] === 'string',
  );
}

function isDraft(value: unknown): value is Draft {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    Array.isArray(record.frames) &&
    record.frames.length === FRAME_COUNT &&
    record.frames.every((frame) => frame === null || frame instanceof Blob) &&
    isDetails(record.details)
  );
}

export async function saveDraft(code: string, draft: Draft): Promise<void> {
  await run('readwrite', (store) =>
    store.put(
      { frames: [...draft.frames], details: { ...draft.details } },
      code,
    ),
  );
}

/** Returns null for a missing or malformed record rather than throwing. */
export async function loadDraft(code: string): Promise<Draft | null> {
  const value: unknown = await run('readonly', (store) => store.get(code));
  return isDraft(value) ? value : null;
}

/** Re-keys a draft, e.g. when a guest keeps their photos for a new strip. */
export async function moveDraft(from: string, to: string): Promise<void> {
  const draft = await loadDraft(from);
  if (draft === null) return;
  await saveDraft(to, draft);
  await clearDraft(from);
}

export async function clearDraft(code: string): Promise<void> {
  await run('readwrite', (store) => store.delete(code));
}
