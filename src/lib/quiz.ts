import { shuffle } from './shuffle';
import type { QuizQuestion, WordItem } from './types';

/**
 * 为指定目标词生成一道四选一题目。
 * 硬规则：
 * 1. 干扰项优先从同一组（单篇或整年）中选取，且不与目标词或正确释义重复。
 * 2. 干扰项之间释义文本互不重复。
 * 3. 若同组内可用不同释义不足 3 个，则从全库 fallbackPool 跨篇补足。
 * 4. 4 个选项再做一次 Fisher-Yates 洗牌，确保正确选项位置分布均匀。
 */
export function makeQuestion(
  target: WordItem,
  pool: readonly WordItem[],
  fallbackPool: readonly WordItem[] = [],
): QuizQuestion {
  const selectedMeanings: string[] = [];
  const used = new Set<string>([target.meaning]);

  // 先从同组候选池随机抽取
  const sameGroupCandidates = shuffle(
    pool.filter((w) => w.word !== target.word && !used.has(w.meaning)),
  );
  for (const item of sameGroupCandidates) {
    if (selectedMeanings.length >= 3) break;
    if (!used.has(item.meaning)) {
      used.add(item.meaning);
      selectedMeanings.push(item.meaning);
    }
  }

  // 若同组去重释义不足 3 个，跨篇补足干扰项
  if (selectedMeanings.length < 3 && fallbackPool.length > 0) {
    const extraCandidates = shuffle(
      fallbackPool.filter((w) => w.word !== target.word && !used.has(w.meaning)),
    );
    for (const item of extraCandidates) {
      if (selectedMeanings.length >= 3) break;
      if (!used.has(item.meaning)) {
        used.add(item.meaning);
        selectedMeanings.push(item.meaning);
      }
    }
  }

  return {
    target,
    word: target.word,
    phonetic: target.phonetic,
    options: shuffle([target.meaning, ...selectedMeanings]),
    answer: target.meaning,
  };
}

/**
 * 计算正确率百分比（取整数，如 27/64 -> 42）
 */
export function calcAccuracy(correct: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((correct / total) * 100);
}
