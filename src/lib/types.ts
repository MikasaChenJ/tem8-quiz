/** 单词条目结构，对应词库 JSON 单条词 */
export interface WordItem {
  /** 篇内序号，从 1 开始连续编号 */
  n: number;
  /** 单词或词组 */
  word: string;
  /** 词性 + 中文释义 */
  meaning: string;
  /** 英式音标，个别词组为空字符串 */
  phonetic: string;
}

/** 单篇文章词表结构 */
export interface Passage {
  /** 篇名，例如 "2016 Passage One" 或 "2021 阅读A卷 Passage One" */
  passage: string;
  /** 该篇词汇数组 */
  words: WordItem[];
}

/** 全量词库类型 */
export type WordBank = Passage[];

/** 学习模式 */
export type StudyMode = 'flashcard' | 'quiz';

/** 年份汇总信息 */
export interface YearSummary {
  year: number;
  totalWords: number;
  passageCount: number;
}

/** 篇目分组标识（用于路由与标题展示） */
export interface StudyGroup {
  /** 路由唯一标识，例如 "2016-all" 或 "2016__Passage-One" */
  id: string;
  /** 所属年份 */
  year: number;
  /** 展示标题，例如 "整年" 或 "Passage One" */
  label: string;
  /** 是否为整年合并组 */
  isFullYear: boolean;
  /** 2021 卷别分组名（仅 2021 单篇存在） */
  paperGroup?: string;
  /** 包含的篇目列表 */
  passages: Passage[];
  /** 合并后的总词数 */
  totalWords: number;
}

/** 四选一单题结构 */
export interface QuizQuestion {
  target: WordItem;
  word: string;
  phonetic: string;
  options: string[];
  answer: string;
}

/** 错词记录 */
export interface WrongRecord {
  word: string;
  phonetic: string;
  meaning: string;
}
