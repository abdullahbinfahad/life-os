/**
 * What this device last agreed on with the cloud, per account:
 * - the cloud row's `updated_at` (so a save only replaces that exact version), and
 * - the snapshot itself (the "base" for a three-way merge).
 * Kept in IndexedDB (large snapshots don't fit beside the app data in localStorage).
 * A small "dirty" flag in localStorage says this device has changes not yet in the cloud,
 * so a reload or crash never mistakes them for stale data.
 */
export type SyncBase = { updatedAt: string; data: Record<string, unknown> };

const DB = 'lifeos-sync';
const STORE = 'base';
let dbPromise: Promise<IDBDatabase | null> | null = null;

function open(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB, 1);
      request.onupgradeneeded = () => { request.result.createObjectStore(STORE); };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    } catch { resolve(null); }
  });
  return dbPromise;
}

const memory = new Map<string, SyncBase>();

export async function loadBase(userId: string): Promise<SyncBase | null> {
  if (memory.has(userId)) return memory.get(userId)!;
  const db = await open();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const request = db.transaction(STORE, 'readonly').objectStore(STORE).get(userId);
      request.onsuccess = () => { const value = (request.result as SyncBase | undefined) ?? null; if (value) memory.set(userId, value); resolve(value); };
      request.onerror = () => resolve(null);
    } catch { resolve(null); }
  });
}

export async function saveBase(userId: string, base: SyncBase) {
  memory.set(userId, base);
  const db = await open();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(base, userId);
      tx.oncomplete = () => resolve(); tx.onerror = () => resolve(); tx.onabort = () => resolve();
    } catch { resolve(); }
  });
}

export async function clearBase(userId: string) {
  memory.delete(userId);
  clearDirty(userId);
  const db = await open();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try { const tx = db.transaction(STORE, 'readwrite'); tx.objectStore(STORE).delete(userId); tx.oncomplete = () => resolve(); tx.onerror = () => resolve(); } catch { resolve(); }
  });
}

const dirtyKey = (userId: string) => `lifeos-sync-dirty:${userId}`;
export function markDirty(userId: string) { try { localStorage.setItem(dirtyKey(userId), String(Date.now())); } catch { /* storage blocked */ } }
export function clearDirty(userId: string) { try { localStorage.removeItem(dirtyKey(userId)); } catch { /* storage blocked */ } }
export function isDirty(userId: string) { try { return localStorage.getItem(dirtyKey(userId)) !== null; } catch { return false; } }
