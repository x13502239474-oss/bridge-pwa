import { AuctionEntry, Contract, Deal, GameSnapshot, ScoreResult, Trick } from '../engine';
import { AiDifficulty } from '../ai';

export type PlayMode = 'TEACHING' | 'ASSISTED' | 'FORMAL';

export interface ReplayKeyMoment {
  stepIndex: number;
  phase: 'AUCTION' | 'PLAY';
  userAction: string;
  recommendedAction: string;
  visibleContextNote: string;
  postMortemNote?: string;
}

export interface SavedGameRecord {
  id: string;
  playedAt: string;
  mode: PlayMode;
  aiDifficulty: AiDifficulty;
  deal: Deal;
  auctionEntries: AuctionEntry[];
  contract: Contract | null;
  tricks: Trick[];
  score: ScoreResult | null;
  snapshot: GameSnapshot;
  bookmarked: boolean;
  keyMoments: ReplayKeyMoment[];
  note?: string;
}

export interface ActiveTableSession {
  savedAt: string;
  mode: PlayMode;
  aiDifficulty: AiDifficulty;
  spectateMode: boolean;
  tutorialDealId?: string;
  snapshot: GameSnapshot;
  keyMoments: ReplayKeyMoment[];
}

const DB_NAME = 'bridge-academy-db';
const DB_VERSION = 1;
const STORE_REPLAYS = 'replays';
const STORE_META = 'meta';
const ACTIVE_SESSION_KEY = 'active_table_session';
const FALLBACK_REPLAYS_KEY = 'bridge_academy_replays_v1';
const FALLBACK_ACTIVE_KEY = 'bridge_academy_active_v1';

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_REPLAYS)) {
        db.createObjectStore(STORE_REPLAYS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function readLocalFallback<T>(key: string, fallback: T): T {
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocalFallback<T>(key: string, value: T): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

export async function saveGameRecord(record: SavedGameRecord): Promise<void> {
  if (!hasIndexedDb()) {
    const list = readLocalFallback<SavedGameRecord[]>(FALLBACK_REPLAYS_KEY, []);
    const next = [record, ...list.filter((r) => r.id !== record.id)].slice(0, 100);
    writeLocalFallback(FALLBACK_REPLAYS_KEY, next);
    return;
  }
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_REPLAYS, 'readwrite');
    tx.objectStore(STORE_REPLAYS).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function listGameRecords(): Promise<SavedGameRecord[]> {
  if (!hasIndexedDb()) {
    const list = readLocalFallback<SavedGameRecord[]>(FALLBACK_REPLAYS_KEY, []);
    return list.sort((a, b) => b.playedAt.localeCompare(a.playedAt));
  }
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_REPLAYS, 'readonly');
    const req = tx.objectStore(STORE_REPLAYS).getAll();
    req.onsuccess = () => {
      const items = (req.result as SavedGameRecord[]) ?? [];
      items.sort((a, b) => b.playedAt.localeCompare(a.playedAt));
      resolve(items);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function deleteGameRecord(id: string): Promise<void> {
  if (!hasIndexedDb()) {
    const list = readLocalFallback<SavedGameRecord[]>(FALLBACK_REPLAYS_KEY, []);
    writeLocalFallback(
      FALLBACK_REPLAYS_KEY,
      list.filter((r) => r.id !== id)
    );
    return;
  }
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_REPLAYS, 'readwrite');
    tx.objectStore(STORE_REPLAYS).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function toggleBookmarkRecord(id: string): Promise<SavedGameRecord | null> {
  const all = await listGameRecords();
  const target = all.find((r) => r.id === id);
  if (!target) return null;
  const updated: SavedGameRecord = { ...target, bookmarked: !target.bookmarked };
  await saveGameRecord(updated);
  return updated;
}

export async function saveActiveSession(session: ActiveTableSession | null): Promise<void> {
  if (!hasIndexedDb()) {
    if (session === null) {
      if (typeof localStorage !== 'undefined') localStorage.removeItem(FALLBACK_ACTIVE_KEY);
    } else {
      writeLocalFallback(FALLBACK_ACTIVE_KEY, session);
    }
    return;
  }
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_META, 'readwrite');
    if (session === null) {
      tx.objectStore(STORE_META).delete(ACTIVE_SESSION_KEY);
    } else {
      tx.objectStore(STORE_META).put(session, ACTIVE_SESSION_KEY);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadActiveSession(): Promise<ActiveTableSession | null> {
  if (!hasIndexedDb()) {
    return readLocalFallback<ActiveTableSession | null>(FALLBACK_ACTIVE_KEY, null);
  }
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_META, 'readonly');
    const req = tx.objectStore(STORE_META).get(ACTIVE_SESSION_KEY);
    req.onsuccess = () => resolve((req.result as ActiveTableSession | undefined) ?? null);
    req.onerror = () => reject(req.error);
  });
}

export async function clearAllGameRecords(): Promise<void> {
  if (!hasIndexedDb()) {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(FALLBACK_REPLAYS_KEY);
      localStorage.removeItem(FALLBACK_ACTIVE_KEY);
    }
    return;
  }
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_REPLAYS, STORE_META], 'readwrite');
    tx.objectStore(STORE_REPLAYS).clear();
    tx.objectStore(STORE_META).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
