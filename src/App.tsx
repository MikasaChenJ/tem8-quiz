import { useCallback, useEffect, useMemo, useState } from 'react';
import { ConfirmModal } from './components/ConfirmModal';
import { Flashcard } from './components/Flashcard';
import { ModePicker } from './components/ModePicker';
import { PassageList } from './components/PassageList';
import { PasswordGate } from './components/PasswordGate';
import { QuizCard, type QuizResultPayload } from './components/QuizCard';
import { ScorePanel } from './components/ScorePanel';
import { SettingsPage } from './components/SettingsPage';
import { WrongBookPage } from './components/WrongBookPage';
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
import { calcAccuracy, makeQuestion } from './lib/quiz';
import {
  applyFontSettingsToDocument,
  loadFontSettings,
  resetFontSettings,
  saveFontSettings,
  type FontSettings,
} from './lib/settings';
import { shuffle } from './lib/shuffle';
import {
  addWrongWordsToBook,
  clearAllProgress,
  clearFlashcardSession,
  clearQuizSession,
  clearWrongBook,
  getWrongBookList,
  hasAnySavedProgress,
  loadProgressStore,
  recordGroupQuizResult,
  removeWrongWordFromBook,
  saveFlashcardSession,
  saveQuizSession,
  type LocalProgressStore,
} from './lib/storage';
import type {
  QuizQuestion,
  StudyMode,
  WordItem,
  WrongRecord,
} from './lib/types';

type ParsedRoute =
  | { view: 'home' }
  | { view: 'year'; year: number }
  | { view: 'study'; groupId: string; mode: StudyMode | null }
  | { view: 'wrong_book' }
  | { view: 'settings' }
  | { view: 'not_found' };

interface ConfirmDialogState {
  title: string;
  message: string;
  cancelText: string;
  confirmText: string;
  onConfirm: () => void;
}

function parseHashRoute(hash: string): ParsedRoute {
  const cleaned = hash.replace(/^#/, '') || '/';
  const [pathPart, queryPart = ''] = cleaned.split('?');

  if (pathPart === '/' || pathPart === '') {
    return { view: 'home' };
  }

  if (pathPart === '/wrong-book') {
    return { view: 'wrong_book' };
  }

  if (pathPart === '/settings') {
    return { view: 'settings' };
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
  const [progressStore, setProgressStore] = useState<LocalProgressStore>(() =>
    loadProgressStore(),
  );
  const [fontSettings, setFontSettings] = useState<FontSettings>(() =>
    loadFontSettings(),
  );

  // 将字体设置实时同步到根节点 CSS 变量与 rem 基准
  useEffect(() => {
    applyFontSettingsToDocument(fontSettings);
  }, [fontSettings]);

  // 学习模式与打乱设置
  const [shuffleEnabled, setShuffleEnabled] = useState<boolean>(false);
  const [roundWords, setRoundWords] = useState<WordItem[]>([]);
  const [flashcardInitialIndex, setFlashcardInitialIndex] = useState<number>(0);

  const [roundQuestions, setRoundQuestions] = useState<QuizQuestion[]>([]);
  const [quizInitialState, setQuizInitialState] = useState<{
    index: number;
    correct: number;
    wrong: number;
    wrongList: WrongRecord[];
  }>({ index: 0, correct: 0, wrong: 0, wrongList: [] });

  const [quizResult, setQuizResult] = useState<QuizResultPayload | null>(null);
  const [quizAnsweredCount, setQuizAnsweredCount] = useState<number>(0);

  // 二次确认弹窗状态
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(
    null,
  );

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

  const wrongBookEntries = useMemo(
    () => getWrongBookList(progressStore),
    [progressStore],
  );

  const flashcardSessionIds = useMemo(
    () => new Set(Object.keys(progressStore.flashcardSessions)),
    [progressStore.flashcardSessions],
  );

  const quizSessionIds = useMemo(
    () => new Set(Object.keys(progressStore.quizSessions)),
    [progressStore.quizSessions],
  );

  // 开启全新一轮（覆盖该组对应模式的旧断点）
  const startNewRound = useCallback(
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
        setFlashcardInitialIndex(0);
        setRoundQuestions([]);
        setProgressStore(
          saveFlashcardSession(groupId, {
            words: orderedWords,
            index: 0,
            shuffle: useShuffle,
          }),
        );
      } else {
        const questions = orderedWords.map((w) =>
          makeQuestion(w, rawList, allBankWords),
        );
        setRoundWords([]);
        setRoundQuestions(questions);
        setQuizInitialState({ index: 0, correct: 0, wrong: 0, wrongList: [] });
        setProgressStore(
          saveQuizSession(groupId, {
            questions,
            index: 0,
            correct: 0,
            wrong: 0,
            wrongList: [],
            shuffle: useShuffle,
          }),
        );
      }

      if (updateHash) {
        navigateTo(`/study/${groupId}?mode=${mode}`);
      }
    },
    [allBankWords, bank],
  );

  // 通过 URL 进入带 mode 的学习页（含刷新或点击「继续上次进度」）时，优先从断点恢复
  useEffect(() => {
    if (route.view !== 'study' || !activeGroup || !route.mode) {
      setRoundWords([]);
      setRoundQuestions([]);
      return;
    }

    const latestStore = loadProgressStore();
    setProgressStore(latestStore);

    if (route.mode === 'flashcard') {
      const saved = latestStore.flashcardSessions[activeGroup.id];
      if (saved && saved.words.length > 0) {
        setRoundWords(saved.words);
        setFlashcardInitialIndex(saved.index);
        setRoundQuestions([]);
        setQuizResult(null);
        setQuizAnsweredCount(0);
        return;
      }
    } else {
      const saved = latestStore.quizSessions[activeGroup.id];
      if (saved && saved.questions.length > 0) {
        setRoundQuestions(saved.questions);
        setQuizInitialState({
          index: saved.index,
          correct: saved.correct,
          wrong: saved.wrong,
          wrongList: saved.wrongList,
        });
        setRoundWords([]);
        setQuizResult(null);
        setQuizAnsweredCount(saved.correct + saved.wrong);
        return;
      }
    }

    // 无断点时按当前打乱开关创建新一轮
    startNewRound(activeGroup.id, route.mode, shuffleEnabled, false);
    // 仅在进入新篇目或切换 URL mode 时触发
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.view, activeGroup?.id, activeMode]);

  // 判断当前是否正在作答且未结束（需二次确认）
  const isMidQuiz =
    ((route.view === 'study' && activeMode === 'quiz' && quizResult === null) ||
      route.view === 'wrong_book') &&
    quizAnsweredCount > 0;

  const runWithQuizGuard = (action: () => void) => {
    if (isMidQuiz) {
      setConfirmDialog({
        title: '暂离当前测验？',
        message:
          route.view === 'wrong_book'
            ? '当前错词测验尚未完成，确定返回吗？'
            : '当前测验进度已自动保存，确定先离开吗？',
        cancelText: '继续答题',
        confirmText: '暂存并离开',
        onConfirm: action,
      });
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
      setQuizAnsweredCount(0);
      if (route.view === 'study') {
        if (activeGroup) {
          navigateTo(`/year/${activeGroup.year}`);
        } else {
          navigateTo('/');
        }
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
    if (route.view === 'wrong_book') {
      return '本地错词本';
    }
    if (route.view === 'settings') {
      return '字体设置';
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

  const savedFlashcardSession =
    activeGroup ? progressStore.flashcardSessions[activeGroup.id] : undefined;
  const savedQuizSession =
    activeGroup ? progressStore.quizSessions[activeGroup.id] : undefined;

  return (
    <div className="min-h-[100dvh] bg-[#F8FAFC] text-[#1F2937]">
      <div className="mx-auto w-full max-w-[540px] px-4 pb-10 pt-4 sm:px-5 sm:pt-6">
        {!unlocked ? (
          <PasswordGate onSuccess={handleUnlockSuccess} />
        ) : (
          <>
            {/* 顶部导航栏 */}
            <header className="mb-5 flex min-h-[46px] items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                {route.view !== 'home' ? (
                  <button
                    type="button"
                    onClick={handleBack}
                    className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 py-1.5 text-base font-semibold text-[#1F6FB2] transition-colors hover:border-[#1F6FB2] hover:bg-[#F2F7FC]"
                  >
                    <span aria-hidden="true">←</span>
                    <span>返回</span>
                  </button>
                ) : (
                  <span className="text-base font-semibold text-[#164E7A]">
                    TEM-8 阅读词汇
                  </span>
                )}

                {breadcrumbText && (
                  <span className="truncate text-[0.9375rem] font-medium text-[#64748B]">
                    {breadcrumbText}
                  </span>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (route.view === 'settings') {
                      window.history.back();
                      return;
                    }
                    runWithQuizGuard(() => navigateTo('/settings'));
                  }}
                  className={`min-h-[44px] shrink-0 rounded-[10px] border px-3.5 py-1.5 text-sm font-medium transition-colors ${
                    route.view === 'settings'
                      ? 'border-[#1F6FB2] bg-[#1F6FB2] text-white'
                      : 'border-[#CBD5E1] bg-white text-[#1F6FB2] hover:border-[#1F6FB2] hover:bg-[#F2F7FC]'
                  }`}
                >
                  设置
                </button>
                <button
                  type="button"
                  onClick={handleLock}
                  title="锁定页面并返回密码输入"
                  className="min-h-[44px] shrink-0 rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 py-1.5 text-sm font-medium text-[#64748B] transition-colors hover:border-[#1F6FB2] hover:text-[#1F6FB2]"
                >
                  锁定
                </button>
              </div>
            </header>

            <main>
              {route.view === 'home' && (
                <YearGrid
                  years={years}
                  totalPassages={bankStats.totalPassages}
                  totalWords={bankStats.totalWords}
                  selectedYear={null}
                  wrongCount={wrongBookEntries.length}
                  completedGroupCount={
                    Object.keys(progressStore.groupHistory).length
                  }
                  hasAnyProgress={hasAnySavedProgress(progressStore)}
                  onSelectYear={(year) => navigateTo(`/year/${year}`)}
                  onOpenWrongBook={() => navigateTo('/wrong-book')}
                  onClearProgress={() =>
                    setConfirmDialog({
                      title: '清空本地学习记录？',
                      message:
                        '将清空本浏览器的断点进度、历史正确率与错词本（不影响解锁状态），确认继续吗？',
                      cancelText: '取消',
                      confirmText: '确认清空',
                      onConfirm: () => {
                        setProgressStore(clearAllProgress());
                      },
                    })
                  }
                />
              )}

              {route.view === 'settings' && (
                <SettingsPage
                  settings={fontSettings}
                  onChange={(next) => setFontSettings(saveFontSettings(next))}
                  onReset={() => setFontSettings(resetFontSettings())}
                />
              )}

              {route.view === 'wrong_book' && (
                <WrongBookPage
                  entries={wrongBookEntries}
                  allBankWords={allBankWords}
                  modalOpen={confirmDialog !== null}
                  onRemoveWord={(word, meaning) => {
                    setProgressStore(removeWrongWordFromBook(word, meaning));
                  }}
                  onClearAll={() =>
                    setConfirmDialog({
                      title: '清空本地错词本？',
                      message: '清空后将移除所有已收录的错词记录，确认继续吗？',
                      cancelText: '取消',
                      confirmText: '确认清空',
                      onConfirm: () => {
                        setProgressStore(clearWrongBook());
                      },
                    })
                  }
                  onQuizProgressChange={setQuizAnsweredCount}
                  onBackHome={() => navigateTo('/')}
                />
              )}

              {route.view === 'year' &&
                (yearGroups.length > 0 ? (
                  <PassageList
                    year={route.year}
                    groups={yearGroups}
                    selectedGroupId={null}
                    historyMap={progressStore.groupHistory}
                    flashcardSessionIds={flashcardSessionIds}
                    quizSessionIds={quizSessionIds}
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
                          startNewRound(
                            activeGroup.id,
                            mode,
                            shuffleEnabled,
                            true,
                          );
                        });
                      }}
                      onToggleShuffle={() => setShuffleEnabled((prev) => !prev)}
                    />

                    {/* 模式选择页存在未完成断点时展示快捷恢复卡片 */}
                    {activeMode === null &&
                      (savedFlashcardSession || savedQuizSession) && (
                        <section className="view-fade space-y-3 rounded-xl border border-[#1F6FB2]/40 bg-[#F2F7FC] p-4">
                          <div className="text-base font-bold text-[#164E7A]">
                            检测到未完成进度，可从断点继续
                          </div>

                          {savedFlashcardSession && (
                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-3">
                              <div className="text-[0.9375rem] text-[#1F2937]">
                                <span className="font-semibold text-[#164E7A]">
                                  闪卡背词
                                </span>{' '}
                                · 第 {savedFlashcardSession.index + 1} /{' '}
                                {savedFlashcardSession.words.length} 张
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setProgressStore(
                                      clearFlashcardSession(activeGroup.id),
                                    )
                                  }
                                  className="min-h-[40px] rounded-lg px-3 text-sm font-medium text-[#64748B] hover:text-[#B91C1C]"
                                >
                                  放弃
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    navigateTo(
                                      `/study/${activeGroup.id}?mode=flashcard`,
                                    )
                                  }
                                  className="min-h-[40px] rounded-lg bg-[#1F6FB2] px-4 text-sm font-bold text-white hover:bg-[#164E7A]"
                                >
                                  继续闪卡
                                </button>
                              </div>
                            </div>
                          )}

                          {savedQuizSession && (
                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-3">
                              <div className="text-[0.9375rem] text-[#1F2937]">
                                <span className="font-semibold text-[#164E7A]">
                                  四选一测验
                                </span>{' '}
                                · 第 {savedQuizSession.index + 1} /{' '}
                                {savedQuizSession.questions.length} 题（对{' '}
                                {savedQuizSession.correct} 错{' '}
                                {savedQuizSession.wrong}）
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setProgressStore(
                                      clearQuizSession(activeGroup.id),
                                    )
                                  }
                                  className="min-h-[40px] rounded-lg px-3 text-sm font-medium text-[#64748B] hover:text-[#B91C1C]"
                                >
                                  放弃
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    navigateTo(
                                      `/study/${activeGroup.id}?mode=quiz`,
                                    )
                                  }
                                  className="min-h-[40px] rounded-lg bg-[#1F6FB2] px-4 text-sm font-bold text-white hover:bg-[#164E7A]"
                                >
                                  继续测验
                                </button>
                              </div>
                            </div>
                          )}
                        </section>
                      )}

                    {activeMode === 'flashcard' && roundWords.length > 0 && (
                      <Flashcard
                        words={roundWords}
                        initialIndex={flashcardInitialIndex}
                        onIndexChange={(nextIndex) => {
                          setProgressStore(
                            saveFlashcardSession(activeGroup.id, {
                              words: roundWords,
                              index: nextIndex,
                              shuffle: shuffleEnabled,
                            }),
                          );
                        }}
                        onFinish={() => {
                          setProgressStore(
                            clearFlashcardSession(activeGroup.id),
                          );
                          navigateTo(`/study/${activeGroup.id}`);
                        }}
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
                            modalOpen={confirmDialog !== null}
                            initialIndex={quizInitialState.index}
                            initialCorrect={quizInitialState.correct}
                            initialWrong={quizInitialState.wrong}
                            initialWrongList={quizInitialState.wrongList}
                            onProgressChange={setQuizAnsweredCount}
                            onSessionProgress={(state) => {
                              setProgressStore(
                                saveQuizSession(activeGroup.id, {
                                  questions: roundQuestions,
                                  index: state.index,
                                  correct: state.correct,
                                  wrong: state.wrong,
                                  wrongList: state.wrongList,
                                  shuffle: shuffleEnabled,
                                }),
                              );
                            }}
                            onComplete={(res) => {
                              clearQuizSession(activeGroup.id);
                              recordGroupQuizResult(
                                activeGroup.id,
                                calcAccuracy(res.correct, res.total),
                              );
                              const latest = addWrongWordsToBook(res.wrongList);
                              setProgressStore(latest);
                              setQuizResult(res);
                            }}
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
        open={confirmDialog !== null}
        title={confirmDialog?.title ?? ''}
        message={confirmDialog?.message ?? ''}
        cancelText={confirmDialog?.cancelText}
        confirmText={confirmDialog?.confirmText}
        onCancel={() => setConfirmDialog(null)}
        onConfirm={() => {
          const action = confirmDialog?.onConfirm;
          setConfirmDialog(null);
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
