import type { YearSummary } from '../lib/types';

interface YearGridProps {
  years: YearSummary[];
  totalPassages: number;
  totalWords: number;
  selectedYear: number | null;
  wrongCount: number;
  completedGroupCount: number;
  hasAnyProgress: boolean;
  onSelectYear: (year: number) => void;
  onOpenWrongBook: () => void;
  onClearProgress: () => void;
}

/** 界面 1：首页 / 年份选择（含本地错词本入口与学习进度概览） */
export function YearGrid({
  years,
  totalPassages,
  totalWords,
  selectedYear,
  wrongCount,
  completedGroupCount,
  hasAnyProgress,
  onSelectYear,
  onOpenWrongBook,
  onClearProgress,
}: YearGridProps) {
  return (
    <section className="view-fade space-y-6">
      <header className="rounded-xl border border-[#CBD5E1] bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-[1.625rem] font-bold tracking-tight text-[#164E7A]">
            专八单词小测
          </h1>
          {completedGroupCount > 0 && (
            <span className="rounded-full bg-[#F2F7FC] px-3 py-1 text-sm font-semibold text-[#1F6FB2]">
              已测 {completedGroupCount} 组
            </span>
          )}
        </div>
        <p className="mt-2 text-base text-[#64748B]">
          2016–2026 真题阅读词汇 · {totalPassages} 篇 · {totalWords} 词
        </p>
        <p className="mt-3 text-base leading-relaxed text-[#1F2937]">
          选择一个真题年份开始：支持闪卡翻转背词与四选一即时自测，学习进度与错词自动保存在本地浏览器。
        </p>
      </header>

      {/* 本地错词本入口 */}
      <button
        type="button"
        onClick={onOpenWrongBook}
        className="flex min-h-[64px] w-full items-center justify-between gap-3 rounded-xl border border-[#CBD5E1] bg-white px-4 py-4 text-left transition-colors duration-150 hover:border-[#1F6FB2]"
      >
        <div>
          <div className="text-[1.125rem] font-bold text-[#164E7A]">本地错词本</div>
          <div className="mt-1 text-sm text-[#64748B]">
            {wrongCount > 0
              ? '针对历次答错的词汇专项闪卡与四选一巩固'
              : '测验中答错的词汇会自动收录于此'}
          </div>
        </div>
        <span
          className={`shrink-0 rounded-full px-3.5 py-1 text-[0.9375rem] font-semibold ${
            wrongCount > 0
              ? 'bg-[#FEF2F2] text-[#B91C1C]'
              : 'bg-[#F8FAFC] text-[#64748B]'
          }`}
        >
          {wrongCount} 词
        </span>
      </button>

      <div>
        <h2 className="mb-3 text-[0.9375rem] font-semibold text-[#64748B]">
          选择年份（共 {years.length} 个年份）
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {years.map((item) => {
            const isSelected = selectedYear === item.year;
            return (
              <button
                key={item.year}
                type="button"
                onClick={() => onSelectYear(item.year)}
                className={`min-h-[64px] rounded-full border px-4 py-3 text-center transition-colors duration-150 ${
                  isSelected
                    ? 'border-[#1F6FB2] bg-[#1F6FB2] text-white'
                    : 'border-[#CBD5E1] bg-white text-[#1F2937] hover:border-[#1F6FB2] hover:text-[#1F6FB2]'
                }`}
              >
                <div className="text-[1.1875rem] font-bold">{item.year} 年</div>
                <div
                  className={`mt-0.5 text-[0.9375rem] ${
                    isSelected ? 'text-white/90' : 'text-[#64748B]'
                  }`}
                >
                  {item.totalWords} 词
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {hasAnyProgress && (
        <div className="pt-2 text-center">
          <button
            type="button"
            onClick={onClearProgress}
            className="min-h-[44px] rounded-[10px] px-4 py-2 text-sm font-medium text-[#64748B] transition-colors hover:text-[#B91C1C]"
          >
            清空本地学习记录
          </button>
        </div>
      )}
    </section>
  );
}
