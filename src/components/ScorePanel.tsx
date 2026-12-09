import { calcAccuracy } from '../lib/quiz';
import type { QuizResultPayload } from './QuizCard';

interface ScorePanelProps {
  result: QuizResultPayload;
  onRestart: () => void;
  onChangePassage: () => void;
  onBackHome: () => void;
}

/** 界面 6：成绩单（正确率 + 答对/答错统计 + 错词清单） */
export function ScorePanel({
  result,
  onRestart,
  onChangePassage,
  onBackHome,
}: ScorePanelProps) {
  const accuracy = calcAccuracy(result.correct, result.total);

  return (
    <section className="view-fade space-y-5">
      <div className="rounded-xl border border-[#CBD5E1] bg-white px-5 py-7 text-center">
        <div className="text-base font-medium text-[#64748B]">本轮测验正确率</div>
        <div className="mt-2 text-[3.375rem] font-bold leading-none text-[#164E7A]">
          {accuracy}%
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2 border-t border-[#E2E8F0] pt-4 text-base">
          <div>
            <div className="text-xl font-bold text-[#2E7D32]">{result.correct}</div>
            <div className="text-sm text-[#64748B]">答对</div>
          </div>
          <div>
            <div className="text-xl font-bold text-[#B91C1C]">{result.wrong}</div>
            <div className="text-sm text-[#64748B]">答错</div>
          </div>
          <div>
            <div className="text-xl font-bold text-[#1F2937]">{result.total}</div>
            <div className="text-sm text-[#64748B]">总题数</div>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <button
          type="button"
          onClick={onRestart}
          className="min-h-[52px] w-full rounded-[10px] bg-[#1F6FB2] px-4 py-3 text-[1.0625rem] font-bold text-white shadow-sm transition-colors duration-150 hover:bg-[#164E7A]"
        >
          重新开始
        </button>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onChangePassage}
            className="min-h-[48px] rounded-[10px] border border-[#1F6FB2] bg-white px-4 py-2.5 text-base font-bold text-[#1F6FB2] transition-colors hover:bg-[#F2F7FC]"
          >
            换一篇
          </button>
          <button
            type="button"
            onClick={onBackHome}
            className="min-h-[48px] rounded-[10px] border border-[#CBD5E1] bg-white px-4 py-2.5 text-base font-bold text-[#1F2937] transition-colors hover:border-[#1F6FB2] hover:text-[#1F6FB2]"
          >
            回首页
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-[#CBD5E1] bg-white p-5">
        <h2 className="text-lg font-bold text-[#164E7A]">
          错词清单（{result.wrongList.length} 词）
        </h2>

        {result.wrongList.length === 0 ? (
          <p className="mt-3 text-base font-medium text-[#2E7D32]">
            本轮全部答对，继续保持！
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[#E2E8F0]">
            {result.wrongList.map((item, idx) => (
              <li key={`${item.word}-${idx}`} className="py-4 first:pt-1 last:pb-1">
                <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                  <span className="word-serif word-size-list break-words font-extrabold text-[#B91C1C]">
                    {item.word}
                  </span>
                  {item.phonetic.trim() !== '' && (
                    <span className="text-base text-[#64748B]">{item.phonetic}</span>
                  )}
                </div>
                <div className="mt-1.5 break-words text-[1.1875rem] font-medium leading-relaxed text-[#1F2937]">
                  {item.meaning}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
