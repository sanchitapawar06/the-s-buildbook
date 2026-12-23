import React from 'react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 no-print" role="dialog" aria-modal="true">
      <div className="surface-card rounded-lg max-w-md w-full p-6 space-y-4 animate-gold-in">
        <h3 className="font-display text-2xl font-semibold text-[#F5F3ED]">{title}</h3>
        <p className="text-sm text-[#A5A5A5] leading-relaxed">{description}</p>
        <div className="flex items-center justify-end gap-3 pt-2">
          <button type="button" onClick={onCancel} className="btn-ghost-gold px-4 py-2 text-xs cursor-pointer">
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
              destructive
                ? 'bg-[#8B2E2E] text-[#F5F3ED] hover:bg-[#A63A3A]'
                : 'btn-gold'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
