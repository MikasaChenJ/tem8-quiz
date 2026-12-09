import { describe, expect, it } from 'vitest';
import { normalizePassword, sha256Hex, verifyPassword } from '../src/lib/auth';
import {
  getBankStats,
  getGroupById,
  getGroupsForYear,
  getWordBank,
  getYearSummaries,
  mergeWords,
} from '../src/lib/data';
import { calcAccuracy, makeQuestion } from '../src/lib/quiz';
import { shuffle } from '../src/lib/shuffle';

describe('shuffle 洗牌算法', () => {
  it('返回原数组的一个排列，长度不变、元素无丢失且不修改原数组', () => {
    const origin = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const snapshot = [...origin];
    const result = shuffle(origin);

    expect(origin).toEqual(snapshot);
    expect(result).toHaveLength(origin.length);
    expect([...result].sort((a, b) => a - b)).toEqual(origin);
  });
});

describe('makeQuestion 四选一出题算法', () => {
  const bank = getWordBank();
  const group = getGroupById(bank, '2016-p1');
  const pool = group ? mergeWords(group.passages) : [];
  const allWords = mergeWords(bank);

  it('选项恒为 4 个、互不重复、仅含 1 个正确答案且干扰项来自同组', () => {
    expect(pool.length).toBeGreaterThanOrEqual(4);
    for (const target of pool) {
      const q = makeQuestion(target, pool, allWords);
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options).size).toBe(4);
      expect(q.options.filter((opt) => opt === target.meaning)).toHaveLength(1);

      const poolMeanings = new Set(pool.map((w) => w.meaning));
      for (const opt of q.options) {
        expect(poolMeanings.has(opt)).toBe(true);
      }
    }
  });

  it('组内词数不足 4 个时能从全库自动补足 4 个不重复选项', () => {
    const tinyPool = pool.slice(0, 2);
    const q = makeQuestion(tinyPool[0], tinyPool, allWords);
    expect(q.options).toHaveLength(4);
    expect(new Set(q.options).size).toBe(4);
    expect(q.options).toContain(tinyPool[0].meaning);
  });
});

describe('calcAccuracy 正确率计算', () => {
  it('全对 100%、全错 0%、文档示例 27/64 显示 42%', () => {
    expect(calcAccuracy(10, 10)).toBe(100);
    expect(calcAccuracy(0, 10)).toBe(0);
    expect(calcAccuracy(27, 64)).toBe(42);
    expect(calcAccuracy(0, 0)).toBe(0);
  });
});

describe('词库索引与 2021 双卷分组', () => {
  const bank = getWordBank();

  it('包含 10 个年份（无 2020 年）、32 个篇目与 1904 个词', () => {
    const years = getYearSummaries(bank);
    expect(years.map((y) => y.year)).toEqual([
      2016, 2017, 2018, 2019, 2021, 2022, 2023, 2024, 2025, 2026,
    ]);
    const stats = getBankStats(bank);
    expect(stats.totalPassages).toBe(32);
    expect(stats.totalWords).toBe(1904);
  });

  it('2021 年包含整年 + 阅读A卷 3 篇 + 阅读补充卷 2 篇', () => {
    const groups = getGroupsForYear(bank, 2021);
    expect(groups).toHaveLength(6);
    expect(groups[0].isFullYear).toBe(true);
    expect(groups.filter((g) => g.paperGroup === '阅读A卷')).toHaveLength(3);
    expect(groups.filter((g) => g.paperGroup === '阅读补充卷')).toHaveLength(2);
  });
});

describe('auth 静态密码校验', () => {
  const testHashes = [sha256Hex('Demo#Pass9')];

  it('正确密码及仅带首尾空格时可通过验证，区分大小写', () => {
    expect(verifyPassword('Demo#Pass9', testHashes)).toBe(true);
    expect(verifyPassword('  Demo#Pass9  ', testHashes)).toBe(true);
    expect(verifyPassword('demo#pass9', testHashes)).toBe(false);
  });

  it('空密码或错误密码必须被拦截', () => {
    expect(verifyPassword('', testHashes)).toBe(false);
    expect(verifyPassword('   ', testHashes)).toBe(false);
    expect(verifyPassword('WRONG-CODE', testHashes)).toBe(false);
  });

  it('sha256Hex 与标准测试向量一致', () => {
    expect(normalizePassword('  Abc#123  ')).toBe('Abc#123');
    expect(sha256Hex('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
  });
});
