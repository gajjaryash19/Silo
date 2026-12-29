import { Loader2 } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';

export function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title = 'Confirm action',
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'danger',
  busy = false,
}) {
  const confirmClasses =
    tone === 'danger'
      ? 'bg-danger text-white hover:bg-danger/90'
      : 'bg-brand text-white hover:bg-brand-hover';

  return (
    <Modal open={open} onClose={busy ? undefined : onClose} title={title} maxWidth="max-w-md" hideClose={busy}>
      {description && <p className="text-[15px] leading-relaxed text-ink-muted">{description}</p>}
      <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
        <button
          type="button"
          disabled={busy}
          onClick={onClose}
          className="btn-press inline-flex min-h-11 items-center justify-center rounded-control border border-line-strong bg-surface px-4 text-[14px] font-medium text-ink hover:bg-surface-sunk disabled:opacity-50"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onConfirm}
          className={`btn-press inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-5 text-[14px] font-semibold disabled:opacity-60 ${confirmClasses}`}
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
