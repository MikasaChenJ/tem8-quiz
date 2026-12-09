import { useEffect, useState } from 'react';
import type { QuizQuestion, WrongRecord } from '../lib/types';
import { ProgressBar } from './ProgressBar';

export interface QuizResultPayload {
  correct: number;
  wrong: number;
  total: number;
  wrongList: WrongRecord[];
}

export interface QuizSessionProgressPayload {
  index: number;
  correct: number;
  wrong: number;
  wrongList: WrongRecord[];
}

interface QuizCardProps {
  questions: QuizQuestion[];
  modalOpen: boolean;
  initialIndex?: number;
  initialCorrect?: number;
  initialWrong?: number;
  initialWrongList?: WrongRecord[];
  onProgressChange: (answeredCount: number) => void;
  onSessionProgress?: (state: QuizSessionProgressPayload) => void;
  onAnswerCorrect?: (word: string, meaning: string) => void;
  onComplete: (result: QuizResultPayload) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

/** 界面 5：四选一测验（即时判分、本题锁定、错词收集、支持断点续学） */
export function QuizCard({
  questions,
  modalOpen,
  initialIndex = 0,
  initialCorrect = 0,
  initialWrong = 0,
  initialWrongList = [],
  onProgressChange,
  onSessionProgress,
  onAnswerCorrect,
  onComplete,
}: QuizCardProps) {
  const clampIndex = (idx: number, len: number) =>
    len <= 0 ? 0 : Math.min(Math.max(idx, 0), len - 1);

  const [index, setIndex] = useState(() =>
    clampIndex(initialIndex, questions.length),
  );
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(initialCorrect);
  const [wrongCount, setWrongCount] = useState(initialWrong);
  const [wrongList, setWrongList] = useState<WrongRecord[]>(initialWrongList);

  // 题目列表变化时初始化本轮或断点恢复态
  useEffect(() => {
    const startIdx = clampIndex(initialIndex, questions.length);
    setIndex(startIdx);
    setSelectedOption(null);
    setCorrectCount(initialCorrect);
    setWrongCount(initialWrong);
    setWrongList(initialWrongList);
    onProgressChange(initialCorrect + initialWrong);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questions]);

  const total = questions.length;
  const currentQ = questions[index];
  const answered = selectedOption !== null;
  const isLast = index >= total - 1;

  const handleSelectOption = (option: string) => {
    if (answered || !currentQ) return;
    setSelectedOption(option);

    const isRight = option === currentQ.answer;
    const nextCorrect = isRight ? correctCount + 1 : correctCount;
    const nextWrong = isRight ? wrongCount : wrongCount + 1;
    const nextWrongList = isRight
      ? wrongList
      : [
          ...wrongList,
          {
            word: currentQ.word,
            phonetic: currentQ.phonetic,
            meaning: currentQ.answer,
          },
        ];

    if (isRight) {
      setCorrectCount(nextCorrect);
      onAnswerCorrect?.(currentQ.word, currentQ.answer);
    } else {
      setWrongCount(nextWrong);
      setWrongList(nextWrongList);
    }

    onProgressChange(nextCorrect + nextWrong);

    // 非最后一题时将断点推进到下一题，避免刷新后对同一题重复计分
    if (!isLast) {
      onSessionProgress?.({
        index: index + 1,
        correct: nextCorrect,
        wrong: nextWrong,
        wrongList: nextWrongList,
      });
    }
  };

  const handleNext = () => {
    if (!answered) return;
    if (isLast) {
      onComplete({
        correct: correctCount,
        wrong: wrongCount,
        total,
        wrongList,
      });
      return;
    }
    setSelectedOption(null);
    setIndex((prev) => prev + 1);
  };

  // 桌面端快捷键：数字 1-4 选择选项，Enter 下一题
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (modalOpen || !currentQ) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (!answered && ['1', '2', '3', '4'].includes(e.key)) {
        const option = currentQ.options[Number(e.key) - 1];
        if (option) {
          e.preventDefault();
          handleSelectOption(option);
        }
      } else if (answered && e.key === 'Enter') {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  if (!currentQ) return null;

  return (
    <section className="view-fade space-y-5">
      <ProgressBar
        current={index + 1}
        total={total}
        unitLabel="题"
        extraRight={`已答对 ${correctCount} · 答错 ${wrongCount}`}
      />

      {/* 题干单词卡片 */}
      <div className="rounded-xl border border-[#CBD5E1] bg-white px-5 py-8 text-center sm:py-9">
        <div className="word-serif word-size-hero break-words font-extrabold leading-tight tracking-tight text-[#164E7A]">
          {currentQ.word}
        </div>
        {answered && currentQ.phonetic.trim() !== '' && (
          <div className="mt-2.5 text-[1.25rem] text-[#64748B]">{currentQ.phonetic}</div>
        )}
      </div>

      {/* 四个纵向选项 */}
      <div className="space-y-3">
        {currentQ.options.map((option, optIdx) => {
          const isCorrectOption = option === currentQ.answer;
          const isUserChoice = option === selectedOption;

          let cardClass =
            'border-[#CBD5E1] bg-white text-[#1F2937] hover:border-[#1F6FB2]';
          let badgeText: string | null = null;
          let badgeClass = '';

          if (answered) {
            if (isCorrectOption) {
              cardClass =
                'border-[#2E7D32] bg-[#F0FDF4] text-[#2E7D32] font-semibold';
              badgeText = '正确';
              badgeClass = 'bg-[#2E7D32] text-white';
            } else if (isUserChoice) {
              cardClass =
                'border-[#B91C1C] bg-[#FEF2F2] text-[#B91C1C] font-semibold';
              badgeText = '错误';
              badgeClass = 'bg-[#B91C1C] text-white';
            } else {
              cardClass = 'border-[#CBD5E1] bg-white text-[#64748B] opacity-75';
            }
          }

          return (
            <button
              key={`${index}-${optIdx}`}
              type="button"
              disabled={answered}
              onClick={() => handleSelectOption(option)}
              className={`flex min-h-[62px] w-full items-center justify-between gap-3 rounded-xl border px-4 py-4 text-left text-[1.25rem] font-medium leading-snug transition-colors duration-75 sm:text-[1.3125rem] ${cardClass}`}
            >
              <span className="break-words">
                <span className="mr-2 font-bold">
                  {OPTION_LETTERS[optIdx] ?? optIdx + 1}.
                </span>
                {option}
              </span>
              {badgeText && (
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[0.8125rem] font-bold ${badgeClass}`}
                >
                  {badgeText}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {answered ? (
        <button
          type="button"
          onClick={handleNext}
          className="min-h-[52px] w-full rounded-[10px] bg-[#1F6FB2] px-4 py-3 text-[1.0625rem] font-bold text-white shadow-sm transition-colors duration-150 hover:bg-[#164E7A]"
        >
          {isLast ? '查看成绩单' : '下一题'}
        </button>
      ) : (
        <p className="text-center text-sm text-[#64748B]">
          本轮进度自动保存在当前浏览器，刷新可继续
        </p>
      )}
    </section>
  );
}
