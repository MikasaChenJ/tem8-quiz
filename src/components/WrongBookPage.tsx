import { useMemo, useState } from 'react';
import { makeQuestion } from '../lib/quiz';
import { shuffle } from '../lib/shuffle';
import type { WrongBookEntry } from '../lib/storage';
import type { QuizQuestion, WordItem } from '../lib/types';
import { Flashcard } from './Flashcard';
import { QuizCard, type QuizResultPayload } from './QuizCard';
import { ScorePanel } from './ScorePanel';

type WrongBookViewMode = 'list' | 'flashcard' | 'quiz';

interface WrongBookPageProps {
  entries: WrongBookEntry[];
  allBankWords: WordItem[];
  modalOpen: boolean;
  onRemoveWord: (word: string, meaning: string) => void;
  onClearAll: () => void;
  onQuizProgressChange: (answeredCount: number) => void;
  onBackHome: () => void;
}

/** 本地错词本页面（列表管理 + 专项闪卡 + 专项四选一测验） */
export function WrongBookPage({
  entries,
  allBankWords,
  modalOpen,
  onRemoveWord,
  onClearAll,
  onQuizProgressChange,
  onBackHome,
}: WrongBookPageProps) {
  const [viewMode, setViewMode] = useState<WrongBookViewMode>('list');
  const [shuffleEnabled, setShuffleEnabled] = useState(true);
  const [flashcardWords, setFlashcardWords] = useState<WordItem[]>([]);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [quizResult, setQuizResult] = useState<QuizResultPayload | null>(null);

  const wrongWordItems: WordItem[] = useMemo(
    () =>
      entries.map((entry, idx) => ({
        n: idx + 1,
        word: entry.word,
        meaning: entry.meaning,
        phonetic: entry.phonetic,
      })),
    [entries],
  );

  const startFlashcard = () => {
    if (wrongWordItems.length === 0) return;
    setFlashcardWords(
      shuffleEnabled ? shuffle(wrongWordItems) : [...wrongWordItems],
    );
    setQuizResult(null);
    onQuizProgressChange(0);
    setViewMode('flashcard');
  };

  const startQuiz = () => {
    if (wrongWordItems.length === 0) return;
    const ordered = shuffleEnabled ? shuffle(wrongWordItems) : [...wrongWordItems];
    setQuizQuestions(
      ordered.map((w) => makeQuestion(w, wrongWordItems, allBankWords)),
    );
    setQuizResult(null);
    onQuizProgressChange(0);
    setViewMode('quiz');
  };

  if (viewMode === 'flashcard' && flashcardWords.length > 0) {
    return (
      <section className="view-fade space-y-4">
        <div className="flex items-center justify-between rounded-xl border border-[#CBD5E1] bg-white px-4 py-3">
          <span className="text-[0.9375rem] font-semibold text-[#164E7A]">
            错词本 · 闪卡复习（{flashcardWords.length} 词）
          </span>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className="min-h-[40px] rounded-[10px] border border-[#CBD5E1] px-3 py-1.5 text-sm font-semibold text-[#1F6FB2] hover:border-[#1F6FB2]"
          >
            返回错词列表
          </button>
        </div>

        <Flashcard
          words={flashcardWords}
          onFinish={() => setViewMode('list')}
        />
      </section>
    );
  }

  if (viewMode === 'quiz') {
    return (
      <section className="view-fade space-y-4">
        <div className="flex items-center justify-between rounded-xl border border-[#CBD5E1] bg-white px-4 py-3">
          <span className="text-[0.9375rem] font-semibold text-[#164E7A]">
            错词本 · 专项测验（答对自动移出）
          </span>
          <button
            type="button"
            onClick={() => {
              onQuizProgressChange(0);
              setQuizResult(null);
              setViewMode('list');
            }}
            className="min-h-[40px] rounded-[10px] border border-[#CBD5E1] px-3 py-1.5 text-sm font-semibold text-[#1F6FB2] hover:border-[#1F6FB2]"
          >
            返回错词列表
          </button>
        </div>

        {quizResult ? (
          <ScorePanel
            result={quizResult}
            onRestart={() => {
              onQuizProgressChange(0);
              setQuizResult(null);
              setViewMode('list');
            }}
            onChangePassage={() => {
              onQuizProgressChange(0);
              setQuizResult(null);
              setViewMode('list');
            }}
            onBackHome={onBackHome}
          />
        ) : (
          <QuizCard
            questions={quizQuestions}
            modalOpen={modalOpen}
            onProgressChange={onQuizProgressChange}
            onAnswerCorrect={(word, meaning) => onRemoveWord(word, meaning)}
            onComplete={(res) => {
              onQuizProgressChange(0);
              setQuizResult(res);
            }}
          />
        )}
      </section>
    );
  }

  return (
    <section className="view-fade space-y-5">
      <div className="rounded-xl border border-[#CBD5E1] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-bold text-[#164E7A]">
            本地错词本 · 共 {entries.length} 词
          </h1>
          <button
            type="button"
            role="switch"
            aria-checked={shuffleEnabled}
            onClick={() => setShuffleEnabled((prev) => !prev)}
            className="flex min-h-[44px] items-center gap-2 rounded-[10px] px-1 text-[0.9375rem] font-medium text-[#1F2937]"
          >
            <span>打乱顺序</span>
            <span
              className={`relative inline-flex h-6 w-10 shrink-0 items-center rounded-full transition-colors duration-150 ${
                shuffleEnabled ? 'bg-[#1F6FB2]' : 'bg-[#CBD5E1]'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform duration-150 ${
                  shuffleEnabled ? 'translate-x-5' : 'translate-x-1'
                }`}
              />
            </span>
          </button>
        </div>
        <p className="mt-2 text-[0.9375rem] leading-relaxed text-[#64748B]">
          测验答错的词会自动收录于此；在「错词专项测验」中答对会自动移出。
        </p>

        {entries.length > 0 && (
          <div className="mt-4 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={startFlashcard}
              className="min-h-[50px] rounded-[10px] border border-[#1F6FB2] bg-white px-4 py-2.5 text-base font-bold text-[#1F6FB2] transition-colors hover:bg-[#F2F7FC]"
            >
              闪卡复习
            </button>
            <button
              type="button"
              onClick={startQuiz}
              className="min-h-[50px] rounded-[10px] bg-[#1F6FB2] px-4 py-2.5 text-base font-bold text-white shadow-sm transition-colors hover:bg-[#164E7A]"
            >
              四选一测验
            </button>
          </div>
        )}
      </div>

      {entries.length === 0 ? (
        <div className="rounded-xl border border-[#CBD5E1] bg-white p-8 text-center">
          <p className="text-lg font-medium text-[#1F2937]">
            错词本暂无词汇
          </p>
          <p className="mt-2 text-[0.9375rem] text-[#64748B]">
            完成任意一篇四选一测验后，答错的词汇会自动收录到这里。
          </p>
          <button
            type="button"
            onClick={onBackHome}
            className="mt-5 min-h-[48px] rounded-[10px] bg-[#1F6FB2] px-6 py-2.5 text-base font-bold text-white hover:bg-[#164E7A]"
          >
            去刷题
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold tracking-wide text-[#64748B]">
              错词列表（按最近答错排序）
            </h2>
            <button
              type="button"
              onClick={onClearAll}
              className="min-h-[40px] rounded-md px-2 text-sm font-medium text-[#64748B] hover:text-[#B91C1C]"
            >
              清空错词本
            </button>
          </div>

          <div className="rounded-xl border border-[#CBD5E1] bg-white px-4 py-2">
            <ul className="divide-y divide-[#E2E8F0]">
              {entries.map((item) => (
                <li
                  key={`${item.word}-${item.meaning}`}
                  className="flex items-start justify-between gap-3 py-4"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                      <span className="word-serif word-size-list break-words font-extrabold text-[#164E7A]">
                        {item.word}
                      </span>
                      {item.phonetic.trim() !== '' && (
                        <span className="text-base text-[#64748B]">
                          {item.phonetic}
                        </span>
                      )}
                      <span className="rounded-full bg-[#FEF2F2] px-2.5 py-0.5 text-[0.8125rem] font-semibold text-[#B91C1C]">
                        错 {item.wrongCount} 次
                      </span>
                    </div>
                    <div className="mt-1.5 break-words text-[1.1875rem] font-medium leading-relaxed text-[#1F2937]">
                      {item.meaning}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onRemoveWord(item.word, item.meaning)}
                    className="min-h-[40px] shrink-0 rounded-[10px] border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm font-medium text-[#64748B] hover:border-[#2E7D32] hover:text-[#2E7D32]"
                  >
                    已掌握
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}
