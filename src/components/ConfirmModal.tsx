interface ConfirmModalProps {
  open: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/** 测验中途退出二次确认弹窗 */
export function ConfirmModal({
  open,
  title,
  message,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div className="w-full max-w-[380px] rounded-xl border border-[#CBD5E1] bg-white p-5 shadow-lg">
        <h2 id="confirm-modal-title" className="text-lg font-bold text-[#164E7A]">
          {title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#1F2937]">{message}</p>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] rounded-[10px] border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-bold text-[#1F2937] hover:border-[#1F6FB2]"
          >
            继续答题
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="min-h-[44px] rounded-[10px] bg-[#B91C1C] px-4 py-2.5 text-sm font-bold text-white hover:opacity-90"
          >
            确认退出
          </button>
        </div>
      </div>
    </div>
  );
}
