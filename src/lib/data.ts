import rawWords from '../data/words.json';
import type { Passage, StudyGroup, WordBank, WordItem, YearSummary } from './types';

/** 获取全量词库 */
export function getWordBank(): WordBank {
  return rawWords as WordBank;
}

/** 从篇名中提取年份（如 "2016 Passage One" -> 2016） */
export function extractYear(passageName: string): number {
  const match = passageName.match(/^(\d{4})\b/);
  return match ? Number(match[1]) : 0;
}

/** 合并多篇词汇为一个数组 */
export function mergeWords(list: readonly Passage[]): WordItem[] {
  return list.flatMap((p) => p.words);
}

/** 按年份筛选篇目 */
export function getPassagesByYear(bank: WordBank, year: number): Passage[] {
  return bank.filter((p) => extractYear(p.passage) === year);
}

/** 获取全库汇总统计（总篇数与总词数） */
export function getBankStats(bank: WordBank): {
  totalPassages: number;
  totalWords: number;
} {
  return {
    totalPassages: bank.length,
    totalWords: bank.reduce((sum, p) => sum + p.words.length, 0),
  };
}

/** 获取全部年份列表及其汇总词数（按年份升序） */
export function getYearSummaries(bank: WordBank): YearSummary[] {
  const map = new Map<number, { totalWords: number; passageCount: number }>();

  for (const passage of bank) {
    const year = extractYear(passage.passage);
    if (!year) continue;
    const prev = map.get(year) ?? { totalWords: 0, passageCount: 0 };
    map.set(year, {
      totalWords: prev.totalWords + passage.words.length,
      passageCount: prev.passageCount + 1,
    });
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => a - b)
    .map(([year, info]) => ({
      year,
      totalWords: info.totalWords,
      passageCount: info.passageCount,
    }));
}

/**
 * 解析篇目展示标签与卷别分组（处理 2021 年阅读A卷 / 阅读补充卷）
 */
function parsePassageMeta(passageName: string, year: number): {
  label: string;
  paperGroup?: string;
} {
  const withoutYear = passageName.replace(new RegExp(`^${year}\\s*`), '').trim();
  const paperMatch = withoutYear.match(/^(阅读\s*A\s*卷|阅读补充卷)\s+(.+)$/);
  if (paperMatch) {
    return {
      paperGroup: paperMatch[1].replace(/\s+/g, ''),
      label: paperMatch[2].trim(),
    };
  }
  return { label: withoutYear || passageName };
}

/** 生成 URL 安全的 groupId */
export function makePassageGroupId(year: number, passageIndexInYear: number): string {
  return `${year}-p${passageIndexInYear + 1}`;
}

export function makeFullYearGroupId(year: number): string {
  return `${year}-all`;
}

/** 获取某年的全部可选组（置顶整年组 + 各单篇组） */
export function getGroupsForYear(bank: WordBank, year: number): StudyGroup[] {
  const passages = getPassagesByYear(bank, year);
  if (passages.length === 0) return [];

  const totalWords = passages.reduce((sum, p) => sum + p.words.length, 0);
  const fullYearGroup: StudyGroup = {
    id: makeFullYearGroupId(year),
    year,
    label: '整年',
    isFullYear: true,
    passages,
    totalWords,
  };

  const singleGroups: StudyGroup[] = passages.map((passage, idx) => {
    const meta = parsePassageMeta(passage.passage, year);
    return {
      id: makePassageGroupId(year, idx),
      year,
      label: meta.label,
      isFullYear: false,
      paperGroup: meta.paperGroup,
      passages: [passage],
      totalWords: passage.words.length,
    };
  });

  return [fullYearGroup, ...singleGroups];
}

/** 根据 groupId 查找对应的学习组 */
export function getGroupById(bank: WordBank, groupId: string): StudyGroup | null {
  const match = groupId.match(/^(\d{4})-(all|p(\d+))$/);
  if (!match) return null;
  const year = Number(match[1]);
  const groups = getGroupsForYear(bank, year);
  return groups.find((g) => g.id === groupId) ?? null;
}
