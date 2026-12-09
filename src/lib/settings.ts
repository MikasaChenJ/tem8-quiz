import type { StorageLike } from './storage';

export const STORAGE_FONT_SETTINGS_KEY = 'tem8_quiz_font_settings_v1';

export const WORD_SCALE_MIN = 0.8;
export const WORD_SCALE_MAX = 1.5;
export const UI_SCALE_MIN = 0.85;
export const UI_SCALE_MAX = 1.35;

/** 字体大小偏好设置 */
export interface FontSettings {
  /** 英文单词缩放倍率（独立于界面字体） */
  wordScale: number;
  /** 其他字体缩放倍率（释义、选项、界面控件） */
  uiScale: number;
}

export const DEFAULT_FONT_SETTINGS: FontSettings = {
  wordScale: 1,
  uiScale: 1,
};

function getDefaultStorage(): StorageLike | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

function clamp(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  const rounded = Math.round(value * 100) / 100;
  return Math.min(Math.max(rounded, min), max);
}

/** 将输入值夹紧到合法缩放区间内 */
export function clampFontSettings(input: Partial<FontSettings>): FontSettings {
  return {
    wordScale: clamp(
      Number(input.wordScale),
      WORD_SCALE_MIN,
      WORD_SCALE_MAX,
      DEFAULT_FONT_SETTINGS.wordScale,
    ),
    uiScale: clamp(
      Number(input.uiScale),
      UI_SCALE_MIN,
      UI_SCALE_MAX,
      DEFAULT_FONT_SETTINGS.uiScale,
    ),
  };
}

/** 读取本地字体偏好设置 */
export function loadFontSettings(
  storage: StorageLike | undefined = getDefaultStorage(),
): FontSettings {
  if (!storage) return { ...DEFAULT_FONT_SETTINGS };
  try {
    const raw = storage.getItem(STORAGE_FONT_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_FONT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<FontSettings>;
    return clampFontSettings(parsed);
  } catch {
    return { ...DEFAULT_FONT_SETTINGS };
  }
}

/** 保存本地字体偏好设置 */
export function saveFontSettings(
  settings: FontSettings,
  storage: StorageLike | undefined = getDefaultStorage(),
): FontSettings {
  const normalized = clampFontSettings(settings);
  if (!storage) return normalized;
  try {
    storage.setItem(STORAGE_FONT_SETTINGS_KEY, JSON.stringify(normalized));
  } catch {
    // 隐私模式或存储受限时静默降级
  }
  return normalized;
}

/** 重置为默认字体大小 */
export function resetFontSettings(
  storage: StorageLike | undefined = getDefaultStorage(),
): FontSettings {
  const defaults = { ...DEFAULT_FONT_SETTINGS };
  if (!storage) return defaults;
  try {
    storage.removeItem(STORAGE_FONT_SETTINGS_KEY);
  } catch {
    // 忽略异常
  }
  return defaults;
}

/** 将字体偏好实时应用到文档根节点（分离单词字体与其它界面字体） */
export function applyFontSettingsToDocument(settings: FontSettings): void {
  if (typeof document === 'undefined') return;
  const normalized = clampFontSettings(settings);
  const root = document.documentElement;
  root.style.fontSize = `${16 * normalized.uiScale}px`;
  root.style.setProperty('--word-scale', String(normalized.wordScale));
  root.style.setProperty('--ui-scale', String(normalized.uiScale));
}
