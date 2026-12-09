import {
  DEFAULT_FONT_SETTINGS,
  UI_SCALE_MAX,
  UI_SCALE_MIN,
  WORD_SCALE_MAX,
  WORD_SCALE_MIN,
  type FontSettings,
} from '../lib/settings';

interface SettingsPageProps {
  settings: FontSettings;
  onChange: (next: FontSettings) => void;
  onReset: () => void;
}

const WORD_PRESETS = [
  { label: '小', scale: 0.85 },
  { label: '标准', scale: 1 },
  { label: '大', scale: 1.15 },
  { label: '特大', scale: 1.3 },
  { label: '超大', scale: 1.45 },
];

const UI_PRESETS = [
  { label: '小', scale: 0.9 },
  { label: '标准', scale: 1 },
  { label: '大', scale: 1.1 },
  { label: '特大', scale: 1.25 },
];

/** 字体设置页：单词字体与释义/界面字体分开调节，实时预览 */
export function SettingsPage({
  settings,
  onChange,
  onReset,
}: SettingsPageProps) {
  const isDefault =
    Math.abs(settings.wordScale - DEFAULT_FONT_SETTINGS.wordScale) < 0.01 &&
    Math.abs(settings.uiScale - DEFAULT_FONT_SETTINGS.uiScale) < 0.01;

  const isPresetMatch = (current: number, target: number) =>
    Math.abs(current - target) < 0.015;

  return (
    <section className="view-fade space-y-5">
      <div className="rounded-xl border border-[#CBD5E1] bg-white p-5">
        <h1 className="text-[1.5rem] font-bold text-[#164E7A]">字体大小设置</h1>
        <p className="mt-1.5 text-[0.9375rem] text-[#64748B]">
          单词字体与释义/界面字体可分开调节，调整后实时生效并自动保存。
        </p>
      </div>

      {/* 实时预览卡片 */}
      <div className="rounded-xl border border-[#1F6FB2]/40 bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-xs font-semibold text-[#1F6FB2]">
            实时效果预览
          </span>
          <span className="text-xs text-[#64748B]">
            单词 {Math.round(settings.wordScale * 100)}% · 其他{' '}
            {Math.round(settings.uiScale * 100)}%
          </span>
        </div>

        <div className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-6 text-center">
          <div className="word-serif word-size-hero break-words font-extrabold leading-tight tracking-tight text-[#164E7A]">
            admission
          </div>
          <div className="mt-2 text-[1.125rem] text-[#64748B]">/ədˈmɪʃn/</div>
          <div className="mt-2.5 text-[1.25rem] font-bold leading-snug text-[#1F2937]">
            (n.) 入场许可；准入
          </div>
        </div>

        <div className="mt-3 rounded-xl border border-[#CBD5E1] bg-white px-4 py-3 text-[1.125rem] font-medium text-[#1F2937]">
          <span className="mr-2 font-bold text-[#164E7A]">A.</span>
          (n.) 入场许可；准入（测验选项效果）
        </div>
      </div>

      {/* 单词字体大小调节 */}
      <div className="rounded-xl border border-[#CBD5E1] bg-white p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[1.125rem] font-bold text-[#164E7A]">
              单词字体大小
            </h2>
            <p className="mt-0.5 text-sm text-[#64748B]">
              仅影响闪卡正面/背面、测验题干及错词列表的英文单词
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-[#F2F7FC] px-3 py-1 text-sm font-bold text-[#1F6FB2]">
            {Math.round(settings.wordScale * 100)}%
          </span>
        </div>

        <div className="grid grid-cols-5 gap-2">
          {WORD_PRESETS.map((preset) => {
            const active = isPresetMatch(settings.wordScale, preset.scale);
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() =>
                  onChange({ ...settings, wordScale: preset.scale })
                }
                className={`min-h-[44px] rounded-[10px] border px-1 py-2 text-center text-sm font-semibold transition-colors ${
                  active
                    ? 'border-[#1F6FB2] bg-[#1F6FB2] text-white'
                    : 'border-[#CBD5E1] bg-white text-[#1F2937] hover:border-[#1F6FB2]'
                }`}
              >
                <div>{preset.label}</div>
                <div
                  className={`text-xs ${
                    active ? 'text-white/90' : 'text-[#64748B]'
                  }`}
                >
                  {Math.round(preset.scale * 100)}%
                </div>
              </button>
            );
          })}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="word-scale-range" className="sr-only">
            单词字体大小滑块
          </label>
          <input
            id="word-scale-range"
            type="range"
            min={WORD_SCALE_MIN}
            max={WORD_SCALE_MAX}
            step={0.05}
            value={settings.wordScale}
            onChange={(e) =>
              onChange({ ...settings, wordScale: Number(e.target.value) })
            }
            className="h-2.5 w-full cursor-pointer accent-[#1F6FB2]"
          />
          <div className="flex justify-between text-xs text-[#64748B]">
            <span>{Math.round(WORD_SCALE_MIN * 100)}%</span>
            <span>100%</span>
            <span>{Math.round(WORD_SCALE_MAX * 100)}%</span>
          </div>
        </div>
      </div>

      {/* 其他字体大小调节 */}
      <div className="rounded-xl border border-[#CBD5E1] bg-white p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[1.125rem] font-bold text-[#164E7A]">
              其他字体大小
            </h2>
            <p className="mt-0.5 text-sm text-[#64748B]">
              控制中文释义、音标、选项、按钮与界面文本
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-[#F2F7FC] px-3 py-1 text-sm font-bold text-[#1F6FB2]">
            {Math.round(settings.uiScale * 100)}%
          </span>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {UI_PRESETS.map((preset) => {
            const active = isPresetMatch(settings.uiScale, preset.scale);
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => onChange({ ...settings, uiScale: preset.scale })}
                className={`min-h-[44px] rounded-[10px] border px-1 py-2 text-center text-sm font-semibold transition-colors ${
                  active
                    ? 'border-[#1F6FB2] bg-[#1F6FB2] text-white'
                    : 'border-[#CBD5E1] bg-white text-[#1F2937] hover:border-[#1F6FB2]'
                }`}
              >
                <div>{preset.label}</div>
                <div
                  className={`text-xs ${
                    active ? 'text-white/90' : 'text-[#64748B]'
                  }`}
                >
                  {Math.round(preset.scale * 100)}%
                </div>
              </button>
            );
          })}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="ui-scale-range" className="sr-only">
            其他字体大小滑块
          </label>
          <input
            id="ui-scale-range"
            type="range"
            min={UI_SCALE_MIN}
            max={UI_SCALE_MAX}
            step={0.05}
            value={settings.uiScale}
            onChange={(e) =>
              onChange({ ...settings, uiScale: Number(e.target.value) })
            }
            className="h-2.5 w-full cursor-pointer accent-[#1F6FB2]"
          />
          <div className="flex justify-between text-xs text-[#64748B]">
            <span>{Math.round(UI_SCALE_MIN * 100)}%</span>
            <span>100%</span>
            <span>{Math.round(UI_SCALE_MAX * 100)}%</span>
          </div>
        </div>
      </div>

      <button
        type="button"
        disabled={isDefault}
        onClick={onReset}
        className={`min-h-[48px] w-full rounded-[10px] border px-4 py-3 text-base font-bold transition-colors ${
          isDefault
            ? 'cursor-not-allowed border-[#CBD5E1] bg-[#F8FAFC] text-[#CBD5E1]'
            : 'border-[#1F6FB2] bg-white text-[#1F6FB2] hover:bg-[#F2F7FC]'
        }`}
      >
        恢复默认大小
      </button>
    </section>
  );
}
