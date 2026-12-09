import type { QuizQuestion, WordItem, WrongRecord } from './types';

export const STORAGE_PROGRESS_KEY = 'tem8_quiz_progress_v1';

/** 闪卡断点会话 */
export interface FlashcardSavedSession {
  words: WordItem[];
  index: number;
  shuffle: boolean;
  updatedAt: string;
}

/** 测验断点会话 */
export interface QuizSavedSession {
  questions: QuizQuestion[];
  index: number;
  correct: number;
  wrong: number;
  wrongList: WrongRecord[];
  shuffle: boolean;
  updatedAt: string;
}

/** 篇目历史测验成绩记录 */
export interface GroupHistoryRecord {
  lastAccuracy: number;
  bestAccuracy: number;
  attempts: number;
  lastStudiedAt: string;
}

/** 本地错词本条目 */
export interface WrongBookEntry {
  word: string;
  phonetic: string;
  meaning: string;
  wrongCount: number;
  lastWrongAt: string;
}

/** 本地学习进度总存储结构 */
export interface LocalProgressStore {
  flashcardSessions: Record<string, FlashcardSavedSession>;
  quizSessions: Record<string, QuizSavedSession>;
  groupHistory: Record<string, GroupHistoryRecord>;
  wrongBook: Record<string, WrongBookEntry>;
}

/** 支持自定义 Storage 以便单元测试注入 */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function getDefaultStorage(): StorageLike | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

export function createEmptyProgressStore(): LocalProgressStore {
  return {
    flashcardSessions: {},
    quizSessions: {},
    groupHistory: {},
    wrongBook: {},
  };
}

/** 读取本地进度总数据（兼容无痕模式与损坏 JSON） */
export function loadProgressStore(
  storage: StorageLike | undefined = getDefaultStorage(),
): LocalProgressStore {
  if (!storage) return createEmptyProgressStore();
  try {
    const raw = storage.getItem(STORAGE_PROGRESS_KEY);
    if (!raw) return createEmptyProgressStore();
    const parsed = JSON.parse(raw) as Partial<LocalProgressStore>;
    return {
      flashcardSessions: parsed.flashcardSessions ?? {},
      quizSessions: parsed.quizSessions ?? {},
      groupHistory: parsed.groupHistory ?? {},
      wrongBook: parsed.wrongBook ?? {},
    };
  } catch {
    return createEmptyProgressStore();
  }
}

/** 保存本地进度总数据 */
export function saveProgressStore(
  store: LocalProgressStore,
  storage: StorageLike | undefined = getDefaultStorage(),
): LocalProgressStore {
  if (!storage) return store;
  try {
    storage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify(store));
  } catch {
    // 隐私模式或存储配额不足时静默降级
  }
  return store;
}

/** 清空全部本地学习记录（不影响密码解锁状态） */
export function clearAllProgress(
  storage: StorageLike | undefined = getDefaultStorage(),
): LocalProgressStore {
  const empty = createEmptyProgressStore();
  if (!storage) return empty;
  try {
    storage.removeItem(STORAGE_PROGRESS_KEY);
  } catch {
    // 忽略异常
  }
  return empty;
}

/** 保存闪卡断点 */
export function saveFlashcardSession(
  groupId: string,
  session: Omit<FlashcardSavedSession, 'updatedAt'>,
  storage: StorageLike | undefined = getDefaultStorage(),
): LocalProgressStore {
  const store = loadProgressStore(storage);
  store.flashcardSessions[groupId] = {
    ...session,
    updatedAt: new Date().toISOString(),
  };
  return saveProgressStore(store, storage);
}

/** 读取指定组闪卡断点 */
export function getFlashcardSession(
  groupId: string,
  storage: StorageLike | undefined = getDefaultStorage(),
): FlashcardSavedSession | null {
  const store = loadProgressStore(storage);
  return store.flashcardSessions[groupId] ?? null;
}

/** 清除指定组闪卡断点 */
export function clearFlashcardSession(
  groupId: string,
  storage: StorageLike | undefined = getDefaultStorage(),
): LocalProgressStore {
  const store = loadProgressStore(storage);
  delete store.flashcardSessions[groupId];
  return saveProgressStore(store, storage);
}

/** 保存测验断点 */
export function saveQuizSession(
  groupId: string,
  session: Omit<QuizSavedSession, 'updatedAt'>,
  storage: StorageLike | undefined = getDefaultStorage(),
): LocalProgressStore {
  const store = loadProgressStore(storage);
  store.quizSessions[groupId] = {
    ...session,
    updatedAt: new Date().toISOString(),
  };
  return saveProgressStore(store, storage);
}

/** 读取指定组测验断点 */
export function getQuizSession(
  groupId: string,
  storage: StorageLike | undefined = getDefaultStorage(),
): QuizSavedSession | null {
  const store = loadProgressStore(storage);
  return store.quizSessions[groupId] ?? null;
}

/** 清除指定组测验断点 */
export function clearQuizSession(
  groupId: string,
  storage: StorageLike | undefined = getDefaultStorage(),
): LocalProgressStore {
  const store = loadProgressStore(storage);
  delete store.quizSessions[groupId];
  return saveProgressStore(store, storage);
}

/** 记录某篇目/整年组测验历史成绩 */
export function recordGroupQuizResult(
  groupId: string,
  accuracy: number,
  storage: StorageLike | undefined = getDefaultStorage(),
): LocalProgressStore {
  const store = loadProgressStore(storage);
  const prev = store.groupHistory[groupId];
  store.groupHistory[groupId] = {
    lastAccuracy: accuracy,
    bestAccuracy: prev ? Math.max(prev.bestAccuracy, accuracy) : accuracy,
    attempts: prev ? prev.attempts + 1 : 1,
    lastStudiedAt: new Date().toISOString(),
  };
  return saveProgressStore(store, storage);
}

/** 生成错词唯一键（同词不同释义也可准确区分） */
export function getWrongWordKey(word: string, meaning: string): string {
  return `${word.trim().toLowerCase()}__${meaning.trim()}`;
}

/** 将一批错词加入错词本（已存在则累加错误次数） */
export function addWrongWordsToBook(
  records: readonly WrongRecord[],
  storage: StorageLike | undefined = getDefaultStorage(),
): LocalProgressStore {
  const store = loadProgressStore(storage);
  if (records.length === 0) return store;

  const now = new Date().toISOString();
  for (const item of records) {
    const key = getWrongWordKey(item.word, item.meaning);
    const prev = store.wrongBook[key];
    store.wrongBook[key] = {
      word: item.word,
      phonetic: item.phonetic,
      meaning: item.meaning,
      wrongCount: prev ? prev.wrongCount + 1 : 1,
      lastWrongAt: now,
    };
  }
  return saveProgressStore(store, storage);
}

/** 从错词本中移除指定错词 */
export function removeWrongWordFromBook(
  word: string,
  meaning: string,
  storage: StorageLike | undefined = getDefaultStorage(),
): LocalProgressStore {
  const store = loadProgressStore(storage);
  const key = getWrongWordKey(word, meaning);
  delete store.wrongBook[key];
  return saveProgressStore(store, storage);
}

/** 清空错词本 */
export function clearWrongBook(
  storage: StorageLike | undefined = getDefaultStorage(),
): LocalProgressStore {
  const store = loadProgressStore(storage);
  store.wrongBook = {};
  return saveProgressStore(store, storage);
}

/** 获取按最近答错时间倒序排列的错词清单 */
export function getWrongBookList(
  store: LocalProgressStore,
): WrongBookEntry[] {
  return Object.values(store.wrongBook).sort((a, b) =>
    b.lastWrongAt.localeCompare(a.lastWrongAt),
  );
}

/** 判断是否存在任意本地学习记录 */
export function hasAnySavedProgress(store: LocalProgressStore): boolean {
  return (
    Object.keys(store.flashcardSessions).length > 0 ||
    Object.keys(store.quizSessions).length > 0 ||
    Object.keys(store.groupHistory).length > 0 ||
    Object.keys(store.wrongBook).length > 0
  );
}
