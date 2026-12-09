import { useEffect, useState } from 'react';
import type { WordItem } from '../lib/types';
import { ProgressBar } from './ProgressBar';

interface FlashcardProps {
  words: WordItem[];
  initialIndex?: number;
  onIndexChange?: (index: number) => void;
  onFinish: () => void;
}

/** 界面 4：闪卡背词（3D 翻转，翻页自动回正面，支持断点续学） */
export function Flashcard({
  words,
  initialIndex = 0,
  onIndexChange,
  onFinish,
}: FlashcardProps) {
  const clampIndex = (idx: number, len: number) =>
    len <= 0 ? 0 : Math.min(Math.max(idx, 0), len - 1);

  const [index, setIndex] = useState(() => clampIndex(initialIndex, words.length));
  const [flipped, setFlipped] = useState(false);

  // 词表重排/恢复断点时同步初始张数
  useEffect(() => {
    setIndex(clampIndex(initialIndex, words.length));
    setFlipped(false);
  }, [words, initialIndex]);

  const total = words.length;
  const currentWord = words[index];
  const isFirst = index === 0;
  const isLast = index >= total - 1;

  const goPrev = () => {
    if (isFirst) return;
    const nextIndex = Math.max(index - 1, 0);
    setFlipped(false);
    setIndex(nextIndex);
    onIndexChange?.(nextIndex);
  };

  const goNextOrFinish = () => {
    if (isLast) {
      onFinish();
      return;
    }
    const nextIndex = Math.min(index + 1, total - 1);
    setFlipped(false);
    setIndex(nextIndex);
    onIndexChange?.(nextIndex);
  };

  // 桌面端快捷键：空格翻面、左右方向键切卡
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((prev) => !prev);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNextOrFinish();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  if (!currentWord) return null;

  return (
    <section className="view-fade space-y-5">
      <ProgressBar
        current={index + 1}
        total={total}
        unitLabel="张"
        extraRight="点按卡片翻面"
      />

      <button
        type="button"
        onClick={() => setFlipped((prev) => !prev)}
        aria-pressed={flipped}
        aria-label={flipped ? '查看正面单词' : '点按查看音标与释义'}
        className={`flashcard-scene block w-full text-left focus:outline-none ${
          flipped ? 'is-flipped' : ''
        }`}
      >
        <div className="flashcard-inner">
          {/* 正面：仅单词 */}
          <div className="flashcard-face flex flex-col items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-5 py-8 text-center shadow-md">
            <span className="mb-3 text-xs font-medium text-[#94A3B8]">
              正面 · 单词
            </span>
            <div className="word-serif max-w-full break-words text-[42px] font-extrabold leading-tight tracking-tight text-[#164E7A] sm:text-[46px]">
              {currentWord.word}
            </div>
            <span className="mt-5 text-sm text-[#64748B]">
              点按查看音标与释义
            </span>
          </div>

          {/* 背面：单词 + 音标（非空时显示） + 释义 */}
          <div className="flashcard-face flashcard-back flex flex-col items-center justify-center rounded-xl border border-[#1F6FB2] bg-white px-5 py-8 text-center shadow-md">
            <span className="mb-2 text-xs font-medium text-[#1F6FB2]">
              背面 · 释义
            </span>
            <div className="word-serif max-w-full break-words text-[32px] font-extrabold leading-tight text-[#164E7A] sm:text-[36px]">
              {currentWord.word}
            </div>
            {currentWord.phonetic.trim() !== '' && (
              <div className="mt-2 text-[20px] text-[#64748B] sm:text-[22px]">
                {currentWord.phonetic}
              </div>
            )}
            <div className="mt-4 max-w-full break-words text-[24px] font-bold leading-snug text-[#1F2937] sm:text-[26px]">
              {currentWord.meaning}
            </div>
          </div>
        </div>
      </button>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={goPrev}
          disabled={isFirst}
          className={`min-h-[52px] rounded-[10px] border px-4 py-3 text-[17px] font-bold transition-colors duration-150 ${
            isFirst
              ? 'cursor-not-allowed border-[#CBD5E1] bg-[#F8FAFC] text-[#CBD5E1]'
              : 'border-[#1F6FB2] bg-white text-[#1F6FB2] hover:bg-[#F2F7FC]'
          }`}
        >
          上一张
        </button>

        <button
          type="button"
          onClick={goNextOrFinish}
          className="min-h-[52px] rounded-[10px] bg-[#1F6FB2] px-4 py-3 text-[17px] font-bold text-white shadow-sm transition-colors duration-150 hover:bg-[#164E7A]"
        >
          {isLast ? '完成' : '下一张'}
        </button>
      </div>

      <p className="hidden text-center text-xs text-[#64748B] sm:block">
        键盘快捷键：空格翻面 · ← 上一张 · → 下一张
      </p>
    </section>
  );
}
