interface ProgressBarProps {
  current: number;
  total: number;
  unitLabel: string;
  extraRight?: string;
}

/** 顶部进度指示（文字进度 + 细进度条双呈现） */
export function ProgressBar({
  current,
  total,
  unitLabel,
  extraRight,
}: ProgressBarProps) {
  const safeTotal = Math.max(total, 1);
  const clamped = Math.min(Math.max(current, 0), safeTotal);
  const percent = Math.round((clamped / safeTotal) * 100);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#64748B] sm:text-sm">
        <span>
          第 <strong className="font-semibold text-[#164E7A]">{clamped}</strong> {unitLabel} / 共{' '}
          {total} {unitLabel}
        </span>
        {extraRight && <span>{extraRight}</span>}
      </div>
      <div
        className="h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0]"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full rounded-full bg-[#1F6FB2] transition-all duration-200"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
