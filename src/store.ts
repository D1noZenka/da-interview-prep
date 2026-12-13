import type { Level, Source } from './content/types';

const PREFIX = 'daprep.';

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): void {
  localStorage.setItem(PREFIX + key, JSON.stringify(value));
}

/* ---------- Налаштування інтерфейсу ---------- */

export interface Prefs {
  theme?: 'light' | 'dark';
  levels: Level[];
  source: 'all' | Source;
  status: 'all' | 'learned' | 'notLearned';
  train: {
    categories: string[]; // порожній масив = усі
    mode: TrainMode;
    courseOnly: boolean;
    timer: boolean;
  };
}

const defaultPrefs: Prefs = {
  levels: ['low', 'medium', 'high'],
  source: 'all',
  status: 'all',
  train: { categories: [], mode: 'default', courseOnly: true, timer: true },
};

export function getPrefs(): Prefs {
  const p = read<Partial<Prefs>>('prefs', {});
  return { ...defaultPrefs, ...p, train: { ...defaultPrefs.train, ...(p.train ?? {}) } };
}

export function setPrefs(patch: Partial<Prefs>): Prefs {
  const next = { ...getPrefs(), ...patch };
  write('prefs', next);
  return next;
}

/* ---------- «Вивчено» ---------- */

let learnedCache: Set<string> | null = null;

export function getLearned(): Set<string> {
  if (!learnedCache) learnedCache = new Set(read<string[]>('learned', []));
  return learnedCache;
}

export function setLearned(id: string, value: boolean): void {
  const s = getLearned();
  if (value) s.add(id);
  else s.delete(id);
  write('learned', [...s]);
}

/* ---------- Тренування ---------- */

export type TrainMode = 'default' | 'intensive' | 'unlimited';
export type Grade = 'know' | 'partial' | 'dontknow' | 'skip';

export interface Answer {
  qid: string;
  level: Level;
  category: string;
  grade: Grade;
  points: number;
  max: number;
  timeSec: number;
  round: number;
  at: number;
}

export interface SessionRecord {
  id: string;
  startedAt: number;
  endedAt: number;
  durationSec: number;
  mode: TrainMode;
  categories: string[]; // порожній = усі
  courseOnly: boolean;
  planned: number | null; // null для «без лімітів»
  answers: Answer[];
  score: number;
  max: number;
  percent: number;
  passed: boolean | null; // null — для «без лімітів» або незавершених
  completed: boolean;
}

/** Стан активного тренування — щоб можна було продовжити після перезавантаження. */
export interface ActiveTraining {
  id: string;
  mode: TrainMode;
  categories: string[];
  courseOnly: boolean;
  timer: boolean;
  startedAt: number;
  pool: string[]; // для «без лімітів» — весь пул
  queue: string[];
  index: number;
  round: number;
  answers: Answer[];
  revealed: boolean;
  cardStartedAt: number;
}

export function getSessions(): SessionRecord[] {
  return read<SessionRecord[]>('sessions', []);
}

export function upsertSession(rec: SessionRecord): void {
  const all = getSessions().filter((s) => s.id !== rec.id);
  all.push(rec);
  all.sort((a, b) => a.startedAt - b.startedAt);
  write('sessions', all);
}

export function getActive(): ActiveTraining | null {
  return read<ActiveTraining | null>('active', null);
}

export function setActive(a: ActiveTraining | null): void {
  if (a) write('active', a);
  else localStorage.removeItem(PREFIX + 'active');
}

/* ---------- Експорт / імпорт ---------- */

export interface ExportData {
  app: 'da-interview-prep';
  version: 1;
  exportedAt: number;
  learned: string[];
  sessions: SessionRecord[];
}

export function exportData(): ExportData {
  return {
    app: 'da-interview-prep',
    version: 1,
    exportedAt: Date.now(),
    learned: [...getLearned()],
    sessions: getSessions(),
  };
}

/** Імпорт зливає дані з поточними: вивчені — об'єднання, тренування — без дублів за id. */
export function importData(data: unknown): { sessions: number; learned: number } {
  const d = data as Partial<ExportData>;
  if (!d || d.app !== 'da-interview-prep' || !Array.isArray(d.learned) || !Array.isArray(d.sessions)) {
    throw new Error('bad format');
  }
  const learned = getLearned();
  for (const id of d.learned) if (typeof id === 'string') learned.add(id);
  write('learned', [...learned]);

  const byId = new Map(getSessions().map((s) => [s.id, s]));
  for (const s of d.sessions) if (s && typeof s.id === 'string') byId.set(s.id, s);
  write('sessions', [...byId.values()].sort((a, b) => a.startedAt - b.startedAt));
  return { sessions: d.sessions.length, learned: d.learned.length };
}

export function clearAll(): void {
  for (const k of ['learned', 'sessions', 'active']) localStorage.removeItem(PREFIX + k);
  learnedCache = null;
}
