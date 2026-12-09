import { useCallback, useEffect, useMemo, useState } from 'react';
import { ConfirmModal } from './components/ConfirmModal';
import { Flashcard } from './components/Flashcard';
import { ModePicker } from './components/ModePicker';
import { PassageList } from './components/PassageList';
import { PasswordGate } from './components/PasswordGate';
import { QuizCard, type QuizResultPayload } from './components/QuizCard';
import { ScorePanel } from './components/ScorePanel';
import { YearGrid } from './components/YearGrid';
import {
  clearUnlockedInStorage,
  isUnlockedInStorage,
  markUnlockedInStorage,
} from './lib/auth';
import {
  getBankStats,
  getGroupById,
  getGroupsForYear,
  getWordBank,
  getYearSummaries,
  mergeWords,
} from './lib/data';
import { makeQuestion } from './lib/quiz';
import { shuffle } from './lib/shuffle';
import type { QuizQuestion, StudyMode, WordItem } from './lib/types';

type ParsedRoute =
  | { view: 'home' }
  | { view: 'year'; year: number }
  | { view: 'study'; groupId: string; mode: StudyMode | null }
  | { view: 'not_found' };

function parseHashRoute(hash: string): ParsedRoute {
  const cleaned = hash.replace(/^#/, '') || '/';
  const [pathPart, queryPart = ''] = cleaned.split('?');

  if (pathPart === '/' || pathPart === '') {
    return { view: 'home' };
  }

  const yearMatch = pathPart.match(/^\/year\/(\d{4})$/);
  if (yearMatch) {
    return { view: 'year', year: Number(yearMatch[1]) };
  }

  const studyMatch = pathPart.match(/^\/study\/([a-zA-Z0-9_-]+)$/);
  if (studyMatch) {
    const params = new URLSearchParams(queryPart);
    const modeParam = params.get('mode');
    const mode: StudyMode | null =
      modeParam === 'flashcard' || modeParam === 'quiz' ? modeParam : null;
    return { view: 'study', groupId: studyMatch[1], mode };
  }

  return { view: 'not_found' };
}

function navigateTo(hashPath: string) {
  const target = hashPath.startsWith('#') ? hashPath : `#${hashPath}`;
  if (window.location.hash !== target) {
    window.location.hash = target;
  }
}

export default function App() {
  const bank = useMemo(() => getWordBank(), []);
  const bankStats = useMemo(() => getBankStats(bank), [bank]);
  const years = useMemo(() => getYearSummaries(bank), [bank]);
  const allBankWords = useMemo(() => mergeWords(bank), [bank]);

  const [unlocked, setUnlocked] = useState<boolean>(() => isUnlockedInStorage());
  const [route, setRoute] = useState<ParsedRoute>(() =>
    parseHashRoute(window.location.hash),
  );

  // 学习模式与打乱设置
  const [shuffleEnabled, setShuffleEnabled] = useState<boolean>(false);
  const [roundWords, setRoundWords] = useState<WordItem[]>([]);
  const [roundQuestions, setRoundQuestions] = useState<QuizQuestion[]>([]);
  const [quizResult, setQuizResult] = useState<QuizResultPayload | null>(null);
  const [quizAnsweredCount, setQuizAnsweredCount] = useState<number>(0);

  // 中途退出二次确认弹窗状态
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  // 监听浏览器前进/后退
  useEffect(() => {
    const handleHashChange = () => {
      setRoute(parseHashRoute(window.location.hash));
      setQuizResult(null);
      setQuizAnsweredCount(0);
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const activeGroup = useMemo(() => {
    if (route.view !== 'study') return null;
    return getGroupById(bank, route.groupId);
  }, [bank, route]);

  const activeMode: StudyMode | null =
    route.view === 'study' ? route.mode : null;

  // 生成新一轮闪卡或测验数据
  const startRound = useCallback(
    (
      groupId: string,
      mode: StudyMode,
      useShuffle: boolean,
      updateHash: boolean,
    ) => {
      const group = getGroupById(bank, groupId);
      if (!group) return;

      const rawList = mergeWords(group.passages);
      const orderedWords = useShuffle ? shuffle(rawList) : [...rawList];

      setQuizResult(null);
      setQuizAnsweredCount(0);

      if (mode === 'flashcard') {
        setRoundWords(orderedWords);
        setRoundQuestions([]);
      } else {
        setRoundWords([]);
        setRoundQuestions(
          orderedWords.map((w) => makeQuestion(w, rawList, allBankWords)),
        );
      }

      if (updateHash) {
        navigateTo(`/study/${groupId}?mode=${mode}`);
      }
    },
    [allBankWords, bank],
  );

  // 当通过直链或刷新进入带 mode 的 study 路由时，初始化轮次数据
  useEffect(() => {
    if (route.view !== 'study' || !activeGroup || !route.mode) {
      setRoundWords([]);
      setRoundQuestions([]);
      return;
    }

    const rawList = mergeWords(activeGroup.passages);
    const orderedWords = shuffleEnabled ? shuffle(rawList) : [...rawList];
    setQuizResult(null);
    setQuizAnsweredCount(0);

    if (route.mode === 'flashcard') {
      setRoundWords(orderedWords);
      setRoundQuestions([]);
    } else {
      setRoundWords([]);
      setRoundQuestions(
        orderedWords.map((w) => makeQuestion(w, rawList, allBankWords)),
      );
    }
    // 仅在进入新篇目或切换 URL mode 时自动初始化，切换打乱开关不打断当前轮次
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.view, activeGroup?.id, activeMode]);

  // 判断当前是否正在作答且未结束（需二次确认）
  const isMidQuiz =
    route.view === 'study' &&
    activeMode === 'quiz' &&
    quizResult === null &&
    quizAnsweredCount > 0;

  const runWithQuizGuard = (action: () => void) => {
    if (isMidQuiz) {
      setPendingAction(() => action);
    } else {
      action();
    }
  };

  const handleUnlockSuccess = () => {
    markUnlockedInStorage();
    setUnlocked(true);
  };

  const handleLock = () => {
    runWithQuizGuard(() => {
      clearUnlockedInStorage();
      setUnlocked(false);
    });
  };

  const handleBack = () => {
    runWithQuizGuard(() => {
      if (route.view === 'study') {
        if (activeGroup) {
          navigateTo(`/year/${activeGroup.year}`);
        } else {
          navigateTo('/');
        }
      } else if (route.view === 'year') {
        navigateTo('/');
      } else {
        navigateTo('/');
      }
    });
  };

  // 构建顶部面包屑文本
  const breadcrumbText = useMemo(() => {
    if (route.view === 'year') {
      return `${route.year} 年`;
    }
    if (route.view === 'study' && activeGroup) {
      const modeText =
        activeMode === 'flashcard'
          ? ' > 闪卡'
          : activeMode === 'quiz'
          ? quizResult
            ? ' > 成绩单'
            : ' > 测验'
          : '';
      return `${activeGroup.year} 年 > ${activeGroup.label}${modeText}`;
    }
    return '';
  }, [activeGroup, activeMode, quizResult, route]);

  const yearGroups = useMemo(() => {
    if (route.view !== 'year') return [];
    return getGroupsForYear(bank, route.year);
  }, [bank, route]);

  return (
    <div className="min-h-[100dvh] bg-[#F8FAFC] text-[#1F2937]">
      <div className="mx-auto w-full max-w-[540px] px-4 pb-10 pt-4 sm:px-5 sm:pt-6">
        {!unlocked ? (
          <PasswordGate onSuccess={handleUnlockSuccess} />
        ) : (
          <>
            {/* 顶部导航栏 */}
            <header className="mb-5 flex min-h-[44px] items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2">
                {route.view !== 'home' ? (
                  <button
                    type="button"
                    onClick={handleBack}
                    className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-[10px] border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm font-semibold text-[#1F6FB2] transition-colors hover:border-[#1F6FB2] hover:bg-[#F2F7FC]"
                  >
                    <span aria-hidden="true">←</span>
                    <span>返回</span>
                  </button>
                ) : (
                  <span className="text-sm font-semibold text-[#164E7A]">
                    TEM-8 阅读词汇
                  </span>
                )}

                {breadcrumbText && (
                  <span className="truncate text-sm font-medium text-[#64748B]">
                    {breadcrumbText}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={handleLock}
                title="锁定页面并返回密码输入"
                className="min-h-[40px] shrink-0 rounded-[10px] border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-medium text-[#64748B] transition-colors hover:border-[#1F6FB2] hover:text-[#1F6FB2]"
              >
                锁定
              </button>
            </header>

            <main>
              {route.view === 'home' && (
                <YearGrid
                  years={years}
                  totalPassages={bankStats.totalPassages}
                  totalWords={bankStats.totalWords}
                  selectedYear={null}
                  onSelectYear={(year) => navigateTo(`/year/${year}`)}
                />
              )}

              {route.view === 'year' &&
                (yearGroups.length > 0 ? (
                  <PassageList
                    year={route.year}
                    groups={yearGroups}
                    selectedGroupId={null}
                    onSelectGroup={(group) => navigateTo(`/study/${group.id}`)}
                  />
                ) : (
                  <NotFoundCard
                    message={`未找到 ${route.year} 年的词库数据。`}
                    onBackHome={() => navigateTo('/')}
                  />
                ))}

              {route.view === 'study' &&
                (activeGroup ? (
                  <div className="space-y-5">
                    <ModePicker
                      pathTitle={`${activeGroup.year} 年 > ${activeGroup.label}`}
                      totalWords={activeGroup.totalWords}
                      activeMode={activeMode}
                      shuffleEnabled={shuffleEnabled}
                      onSelectMode={(mode) => {
                        runWithQuizGuard(() => {
                          if (activeMode === mode && quizResult === null) {
                            // 重复点击当前模式时，直接重开一轮
                            startRound(
                              activeGroup.id,
                              mode,
                              shuffleEnabled,
                              false,
                            );
                          } else {
                            startRound(
                              activeGroup.id,
                              mode,
                              shuffleEnabled,
                              true,
                            );
                          }
                        });
                      }}
                      onToggleShuffle={() => setShuffleEnabled((prev) => !prev)}
                    />

                    {activeMode === 'flashcard' && roundWords.length > 0 && (
                      <Flashcard
                        words={roundWords}
                        onFinish={() => navigateTo(`/study/${activeGroup.id}`)}
                      />
                    )}

                    {activeMode === 'quiz' &&
                      (quizResult ? (
                        <ScorePanel
                          result={quizResult}
                          onRestart={() => {
                            setQuizResult(null);
                            setQuizAnsweredCount(0);
                            navigateTo(`/study/${activeGroup.id}`);
                          }}
                          onChangePassage={() =>
                            navigateTo(`/year/${activeGroup.year}`)
                          }
                          onBackHome={() => navigateTo('/')}
                        />
                      ) : (
                        roundQuestions.length > 0 && (
                          <QuizCard
                            questions={roundQuestions}
                            modalOpen={pendingAction !== null}
                            onProgressChange={setQuizAnsweredCount}
                            onComplete={setQuizResult}
                          />
                        )
                      ))}
                  </div>
                ) : (
                  <NotFoundCard
                    message="未找到该篇目或分组，可能链接有误。"
                    onBackHome={() => navigateTo('/')}
                  />
                ))}

              {route.view === 'not_found' && (
                <NotFoundCard
                  message="页面路径不存在，请返回首页重新选择。"
                  onBackHome={() => navigateTo('/')}
                />
              )}
            </main>
          </>
        )}
      </div>

      <ConfirmModal
        open={pendingAction !== null}
        title="退出本轮测验？"
        message="退出后本轮成绩不保存，确定离开当前测验吗？"
        onCancel={() => setPendingAction(null)}
        onConfirm={() => {
          const action = pendingAction;
          setPendingAction(null);
          action?.();
        }}
      />
    </div>
  );
}

function NotFoundCard({
  message,
  onBackHome,
}: {
  message: string;
  onBackHome: () => void;
}) {
  return (
    <div className="view-fade rounded-xl border border-[#CBD5E1] bg-white p-6 text-center">
      <p className="text-base text-[#1F2937]">{message}</p>
      <button
        type="button"
        onClick={onBackHome}
        className="mt-4 min-h-[44px] rounded-[10px] bg-[#1F6FB2] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#164E7A]"
      >
        返回首页
      </button>
    </div>
  );
}
