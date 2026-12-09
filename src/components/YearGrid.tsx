import type { YearSummary } from '../lib/types';

interface YearGridProps {
  years: YearSummary[];
  totalPassages: number;
  totalWords: number;
  selectedYear: number | null;
  onSelectYear: (year: number) => void;
}

/** 界面 1：首页 / 年份选择 */
export function YearGrid({
  years,
  totalPassages,
  totalWords,
  selectedYear,
  onSelectYear,
}: YearGridProps) {
  return (
    <section className="view-fade space-y-6">
      <header className="rounded-xl border border-[#CBD5E1] bg-white p-5 sm:p-6">
        <h1 className="text-2xl font-bold tracking-tight text-[#164E7A]">
          专八单词小测
        </h1>
        <p className="mt-2 text-sm text-[#64748B]">
          2016–2026 真题阅读词汇 · {totalPassages} 篇 · {totalWords} 词
        </p>
        <p className="mt-3 text-sm leading-relaxed text-[#1F2937]">
          选择一个真题年份开始：支持闪卡翻转背词与四选一即时自测。
        </p>
      </header>

      <div>
        <h2 className="mb-3 text-sm font-semibold text-[#64748B]">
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
                className={`min-h-[56px] rounded-full border px-4 py-3 text-center transition-colors duration-150 ${
                  isSelected
                    ? 'border-[#1F6FB2] bg-[#1F6FB2] text-white'
                    : 'border-[#CBD5E1] bg-white text-[#1F2937] hover:border-[#1F6FB2] hover:text-[#1F6FB2]'
                }`}
              >
                <div className="text-base font-bold">{item.year} 年</div>
                <div
                  className={`mt-0.5 text-[13px] ${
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
    </section>
  );
}
