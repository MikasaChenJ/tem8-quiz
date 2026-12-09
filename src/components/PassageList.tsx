import type { GroupHistoryRecord } from '../lib/storage';
import type { StudyGroup } from '../lib/types';

interface PassageListProps {
  year: number;
  groups: StudyGroup[];
  selectedGroupId: string | null;
  historyMap: Record<string, GroupHistoryRecord>;
  flashcardSessionIds: Set<string>;
  quizSessionIds: Set<string>;
  onSelectGroup: (group: StudyGroup) => void;
}

/** 界面 2：篇目选择（置顶整年 + 按卷分组的篇目列表 + 历史成绩与进行中状态标记） */
export function PassageList({
  year,
  groups,
  selectedGroupId,
  historyMap,
  flashcardSessionIds,
  quizSessionIds,
  onSelectGroup,
}: PassageListProps) {
  const fullYearGroup = groups.find((g) => g.isFullYear);
  const singleGroups = groups.filter((g) => !g.isFullYear);

  // 检查是否存在卷别分组（如 2021 阅读A卷 / 阅读补充卷）
  const hasPaperGroups = singleGroups.some((g) => Boolean(g.paperGroup));
  const groupedSections: Array<{ title: string | null; items: StudyGroup[] }> = [];

  if (hasPaperGroups) {
    const map = new Map<string, StudyGroup[]>();
    for (const item of singleGroups) {
      const key = item.paperGroup ?? '其他篇目';
      const list = map.get(key) ?? [];
      list.push(item);
      map.set(key, list);
    }
    for (const [title, items] of map.entries()) {
      groupedSections.push({ title, items });
    }
  } else {
    groupedSections.push({ title: null, items: singleGroups });
  }

  const renderStatusBadges = (groupId: string, isSelected: boolean) => {
    const history = historyMap[groupId];
    const inProgress =
      flashcardSessionIds.has(groupId) || quizSessionIds.has(groupId);

    return (
      <div className="flex flex-wrap items-center justify-end gap-1.5">
        {inProgress && (
          <span
            className={`rounded-full px-2.5 py-0.5 text-[0.8125rem] font-semibold ${
              isSelected
                ? 'bg-white/25 text-white'
                : 'bg-[#F2F7FC] text-[#1F6FB2]'
            }`}
          >
            进行中
          </span>
        )}
        {history && (
          <span
            className={`rounded-full px-2.5 py-0.5 text-[0.8125rem] font-semibold ${
              isSelected
                ? 'bg-white/25 text-white'
                : history.lastAccuracy >= 80
                ? 'bg-[#F0FDF4] text-[#2E7D32]'
                : 'bg-[#F2F7FC] text-[#1F6FB2]'
            }`}
          >
            最近 {history.lastAccuracy}%
          </span>
        )}
      </div>
    );
  };

  return (
    <section className="view-fade space-y-5">
      <div className="rounded-xl border border-[#CBD5E1] bg-white p-5">
        <h1 className="text-2xl font-bold text-[#164E7A]">
          {year} 年 · 共 {fullYearGroup?.totalWords ?? 0} 词
        </h1>
        <p className="mt-1.5 text-[0.9375rem] text-[#64748B]">
          选择单篇文章或整年合并词表进行学习
        </p>
      </div>

      {fullYearGroup && (
        <div>
          <h2 className="mb-2 text-sm font-semibold tracking-wide text-[#64748B]">
            整年合集
          </h2>
          <button
            type="button"
            onClick={() => onSelectGroup(fullYearGroup)}
            className={`flex min-h-[62px] w-full items-center justify-between gap-3 rounded-xl border px-4 py-4 text-left transition-colors duration-150 ${
              selectedGroupId === fullYearGroup.id
                ? 'border-[#1F6FB2] bg-[#1F6FB2] text-white'
                : 'border-[#1F6FB2] bg-[#F2F7FC] text-[#164E7A] hover:bg-[#1F6FB2] hover:text-white'
            }`}
          >
            <div>
              <div className="text-[1.125rem] font-bold">整年全部篇目</div>
              <div
                className={`mt-1 text-sm ${
                  selectedGroupId === fullYearGroup.id
                    ? 'text-white/90'
                    : 'text-[#64748B]'
                }`}
              >
                合并 {fullYearGroup.passages.length} 篇文章词汇
              </div>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <span
                className={`rounded-full px-3 py-1 text-[0.9375rem] font-semibold ${
                  selectedGroupId === fullYearGroup.id
                    ? 'bg-white/20 text-white'
                    : 'bg-white text-[#1F6FB2]'
                }`}
              >
                {fullYearGroup.totalWords} 词
              </span>
              {renderStatusBadges(
                fullYearGroup.id,
                selectedGroupId === fullYearGroup.id,
              )}
            </div>
          </button>
        </div>
      )}

      <div className="space-y-4">
        {groupedSections.map((section, idx) => (
          <div key={section.title ?? `section-${idx}`} className="space-y-2.5">
            <h2 className="text-sm font-semibold tracking-wide text-[#64748B]">
              {section.title ?? '真题篇目'}
            </h2>
            <div className="space-y-2.5">
              {section.items.map((item) => {
                const isSelected = selectedGroupId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectGroup(item)}
                    className={`flex min-h-[60px] w-full items-center justify-between gap-3 rounded-xl border px-4 py-4 text-left transition-colors duration-150 ${
                      isSelected
                        ? 'border-[#1F6FB2] bg-[#1F6FB2] text-white'
                        : 'border-[#CBD5E1] bg-white text-[#1F2937] hover:border-[#1F6FB2]'
                    }`}
                  >
                    <span className="break-words text-[1.125rem] font-semibold">
                      {item.label}
                    </span>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span
                        className={`rounded-full px-3 py-1 text-[0.9375rem] font-medium ${
                          isSelected
                            ? 'bg-white/20 text-white'
                            : 'bg-[#F8FAFC] text-[#64748B]'
                        }`}
                      >
                        {item.totalWords} 词
                      </span>
                      {renderStatusBadges(item.id, isSelected)}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
