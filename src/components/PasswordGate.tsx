import { useState, type FormEvent } from 'react';
import { verifyPassword } from '../lib/auth';

interface PasswordGateProps {
  onSuccess: () => void;
}

/** 前端静态密码锁屏页 */
export function PasswordGate({ onSuccess }: PasswordGateProps) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (verifyPassword(password)) {
      setError('');
      onSuccess();
      return;
    }
    setError('密码不正确，请检查后重新输入');
  };

  return (
    <div className="view-fade flex min-h-[calc(100dvh-2rem)] flex-col items-center justify-center px-1 py-6">
      <div className="w-full rounded-xl border border-[#CBD5E1] bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#F2F7FC] text-[#1F6FB2]">
            <svg
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
              />
            </svg>
          </div>
          <h1 className="text-[1.625rem] font-bold text-[#164E7A]">专八单词小测</h1>
          <p className="mt-2 text-base text-[#64748B]">
            2016–2026 专八真题阅读词汇 · 请输入访问密码
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="access-password" className="sr-only">
              访问密码
            </label>
            <div className="relative">
              <input
                id="access-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError('');
                }}
                placeholder="请输入访问密码"
                autoComplete="current-password"
                autoFocus
                className="min-h-[52px] w-full rounded-[10px] border border-[#CBD5E1] bg-white px-4 pr-16 text-[1.0625rem] text-[#1F2937] outline-none transition-colors focus:border-[#1F6FB2] focus:ring-2 focus:ring-[#1F6FB2]/20"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md px-2.5 py-1.5 text-sm font-medium text-[#64748B] hover:text-[#1F6FB2]"
              >
                {showPassword ? '隐藏' : '显示'}
              </button>
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-[#B91C1C]/20 bg-[#FEF2F2] px-3 py-2 text-[0.9375rem] font-medium text-[#B91C1C]"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            className="min-h-[52px] w-full rounded-[10px] bg-[#1F6FB2] px-4 py-3 text-[1.0625rem] font-bold text-white shadow-sm transition-colors hover:bg-[#164E7A] active:scale-[0.99]"
          >
            进入小测
          </button>
        </form>

        <p className="mt-5 text-center text-sm leading-relaxed text-[#64748B]">
          验证成功后将记住当前设备浏览器，下次打开无需重复输入。
        </p>
      </div>
    </div>
  );
}
