import type { StudyMode } from '../lib/types';

interface ModePickerProps {
  pathTitle: string;
  totalWords: number;
  activeMode: StudyMode | null;
  shuffleEnabled: boolean;
  onSelectMode: (mode: StudyMode) => void;
  onToggleShuffle: () => void;
}

/** 界面 3：模式选择（闪卡背词 / 四选一测验 + 打乱顺序开关） */
export function ModePicker({
  pathTitle,
  totalWords,
  activeMode,
  shuffleEnabled,
  onSelectMode,
  onToggleShuffle,
}: ModePickerProps) {
  return (
    <section className="view-fade rounded-xl border border-[#CBD5E1] bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-base font-semibold text-[#164E7A]">
          {pathTitle} · {totalWords} 词
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={shuffleEnabled}
          onClick={onToggleShuffle}
          className="flex min-h-[44px] items-center gap-2.5 rounded-[10px] px-2 py-1.5 text-base font-medium text-[#1F2937]"
        >
          <span>打乱顺序</span>
          <span
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-150 ${
              shuffleEnabled ? 'bg-[#1F6FB2]' : 'bg-[#CBD5E1]'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform duration-150 ${
                shuffleEnabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </span>
        </button>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onSelectMode('flashcard')}
          className={`min-h-[52px] rounded-[10px] border px-4 py-3 text-[1.0625rem] font-bold transition-colors duration-150 ${
            activeMode === 'flashcard'
              ? 'border-[#1F6FB2] bg-[#1F6FB2] text-white shadow-sm'
              : 'border-[#1F6FB2] bg-white text-[#1F6FB2] hover:bg-[#F2F7FC]'
          }`}
        >
          闪卡背词
        </button>

        <button
          type="button"
          onClick={() => onSelectMode('quiz')}
          className={`min-h-[52px] rounded-[10px] border px-4 py-3 text-[1.0625rem] font-bold transition-colors duration-150 ${
            activeMode === 'quiz'
              ? 'border-[#1F6FB2] bg-[#1F6FB2] text-white shadow-sm'
              : 'border-[#1F6FB2] bg-white text-[#1F6FB2] hover:bg-[#F2F7FC]'
          }`}
        >
          四选一测验
        </button>
      </div>

      {!activeMode && (
        <p className="mt-3 text-center text-[0.9375rem] text-[#64748B]">
          请选择一种学习模式立即开始；开关「打乱顺序」将在下一轮生效。
        </p>
      )}
    </section>
  );
}
