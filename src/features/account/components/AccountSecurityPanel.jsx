import { Check, Eye, EyeOff, LogOut, ShieldCheck } from 'lucide-react';

export function AccountSecurityPanel({
  user,
  currentPassword,
  setCurrentPassword,
  newPassword,
  setNewPassword,
  confirmPassword,
  setConfirmPassword,
  showCurrentPw,
  setShowCurrentPw,
  showNewPw,
  setShowNewPw,
  pwError,
  pwChecks,
  pwScore,
  savingPw,
  onChangePassword,
  otpSending,
  onSendOtp,
  onAddPhone,
  onSignOutClick,
}) {
  return (
    <div className="grid grid-cols-1 gap-10 xl:grid-cols-12">
      <form onSubmit={onChangePassword} noValidate className="space-y-4 xl:col-span-7">
        <div className="border-b border-line pb-5">
          <h2 className="font-display text-[24px] font-semibold tracking-[-0.03em] text-ink">
            Password
          </h2>
          <p className="mt-1 text-[14px] text-ink-muted">
            Keep your account protected with a strong, unique password.
          </p>
        </div>

        {pwError && (
          <p role="alert" className="rounded-[12px] bg-danger-soft px-4 py-3 text-[13px] font-medium text-danger">
            {pwError}
          </p>
        )}

        <div>
          <label htmlFor="pw-current" className="mb-1.5 block text-[13px] font-medium text-ink">
            Current password
          </label>
          <div className="relative">
            <input
              id="pw-current"
              type={showCurrentPw ? 'text' : 'password'}
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="h-11 w-full rounded-[12px] border border-line-strong bg-canvas/50 pl-4 pr-12 text-[14px] focus:border-brand focus:bg-surface focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowCurrentPw((v) => !v)}
              aria-label={showCurrentPw ? 'Hide current password' : 'Show current password'}
              className="btn-press absolute right-0 top-0 flex h-11 w-11 items-center justify-center text-ink-muted hover:text-ink"
            >
              {showCurrentPw ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="pw-new" className="mb-1.5 block text-[13px] font-medium text-ink">
            New password
          </label>
          <div className="relative">
            <input
              id="pw-new"
              type={showNewPw ? 'text' : 'password'}
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="h-11 w-full rounded-[12px] border border-line-strong bg-canvas/50 pl-4 pr-12 text-[14px] focus:border-brand focus:bg-surface focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowNewPw((v) => !v)}
              aria-label={showNewPw ? 'Hide new password' : 'Show new password'}
              className="btn-press absolute right-0 top-0 flex h-11 w-11 items-center justify-center text-ink-muted hover:text-ink"
            >
              {showNewPw ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
            </button>
          </div>

          <div className="mt-2.5 grid grid-cols-4 gap-1.5" aria-hidden="true">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className={`h-1 rounded-full transition-colors duration-200 ${
                  idx < pwScore
                    ? pwScore >= 4
                      ? 'bg-ok'
                      : pwScore >= 3
                        ? 'bg-brand'
                        : 'bg-warn'
                    : 'bg-surface-sunk'
                }`}
              />
            ))}
          </div>
          <ul className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {pwChecks.map((check) => (
              <li
                key={check.label}
                className={`flex items-center gap-1.5 text-[12px] ${check.ok ? 'text-ok' : 'text-ink-subtle'}`}
              >
                <Check className={`h-3.5 w-3.5 ${check.ok ? 'opacity-100' : 'opacity-30'}`} strokeWidth={2.2} aria-hidden="true" />
                <span>{check.label}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <label htmlFor="pw-confirm" className="mb-1.5 block text-[13px] font-medium text-ink">
            Confirm new password
          </label>
          <input
            id="pw-confirm"
            type="password"
            required
            minLength={8}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="h-11 w-full rounded-[12px] border border-line-strong bg-canvas/50 px-4 text-[14px] focus:border-brand focus:bg-surface focus:outline-none"
          />
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={savingPw}
            className="btn-press inline-flex min-h-11 items-center justify-center rounded-full bg-brand px-7 text-[14px] font-semibold text-white hover:bg-brand-hover disabled:opacity-60"
          >
            {savingPw ? 'Updating...' : 'Update password'}
          </button>
        </div>
      </form>

      <div className="space-y-4 xl:col-span-5">
        <div className="rounded-plinth bg-canvas p-5 ring-1 ring-black/[0.05]">
          <div className="flex items-center gap-2 text-[14px] font-semibold text-ink">
            <ShieldCheck className="h-4.5 w-4.5 text-ink" strokeWidth={1.75} aria-hidden="true" />
            <span>Verification channels</span>
          </div>
          <div className="mt-4 space-y-3 divide-y divide-line">
            <div className="flex items-center justify-between gap-3 pt-1">
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-ink">Email</p>
                <p className="truncate text-[12px] text-ink-muted">{user?.email}</p>
              </div>
              {user?.email_verified ? (
                <span className="shrink-0 rounded-full bg-ok-soft px-2.5 py-1 text-[12px] font-semibold text-ok">
                  Verified
                </span>
              ) : (
                <button
                  type="button"
                  disabled={otpSending}
                  onClick={() => onSendOtp('email')}
                  className="btn-press shrink-0 rounded-full bg-obsidian px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-ink-hover disabled:opacity-50"
                >
                  Send OTP
                </button>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 pt-3">
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-ink">Phone</p>
                <p className="truncate text-[12px] text-ink-muted tabular-nums">
                  {user?.phone_number || 'Not added'}
                </p>
              </div>
              {!user?.phone_number ? (
                <button
                  type="button"
                  onClick={onAddPhone}
                  className="shrink-0 text-[12px] font-semibold text-brand hover:underline"
                >
                  Add
                </button>
              ) : user?.phone_verified ? (
                <span className="shrink-0 rounded-full bg-ok-soft px-2.5 py-1 text-[12px] font-semibold text-ok">
                  Verified
                </span>
              ) : (
                <button
                  type="button"
                  disabled={otpSending}
                  onClick={() => onSendOtp('phone')}
                  className="btn-press shrink-0 rounded-full bg-obsidian px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-ink-hover disabled:opacity-50"
                >
                  Send OTP
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-plinth bg-canvas p-5 ring-1 ring-black/[0.05]">
          <p className="text-[13px] font-semibold text-ink">Session protection</p>
          <p className="mt-1.5 text-[13px] leading-relaxed text-ink-muted">
            Your active session uses HTTP-only cookies paired with rotating CSRF protection tokens.
          </p>
          <button
            type="button"
            onClick={onSignOutClick}
            className="btn-press mt-4 inline-flex min-h-9.5 items-center gap-1.5 rounded-full border-2 border-danger/30 px-4 text-[13px] font-semibold text-danger hover:bg-danger-soft"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign out of session</span>
          </button>
        </div>
      </div>
    </div>
  );
}
