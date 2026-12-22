import { X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="bg-[#fcf9f2] border border-[#e4d6be] rounded-xl shadow-xl max-w-md w-full p-6">
        <div className="flex items-start justify-between gap-4 mb-3">
          <h2 id="confirm-dialog-title" className="font-display text-2xl font-semibold text-[#231810]">
            {title}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            aria-label={cancelLabel}
            className="text-[#5c4838] hover:text-[#231810] cursor-pointer p-1"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <p className="text-sm text-[#5c4838] leading-relaxed mb-6">{description}</p>
        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-[#231810] border border-[#d6c3a3] rounded-lg hover:bg-[#f5ede0] transition-colors cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 text-sm font-medium text-[#fcf9f2] rounded-lg transition-colors cursor-pointer ${
              destructive ? 'bg-[#8e1c1c] hover:bg-[#6f1414]' : 'bg-[#245c36] hover:bg-[#1a4528]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
