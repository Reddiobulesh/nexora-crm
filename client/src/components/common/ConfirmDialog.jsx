import Modal from './Modal';

export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed?',
  confirmLabel = 'Confirm',
  tone = 'danger',
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-md">
      <p className="text-sm text-[#778398] leading-relaxed">{message}</p>
      <div className="mt-6 flex items-center justify-end gap-2.5">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-xl border border-[#E6EAF0] text-xs font-semibold text-[#202B3C] hover:bg-[#F5F7FB] cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => {
            onConfirm();
            onClose();
          }}
          className={`px-4 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer ${
            tone === 'danger'
              ? 'bg-rose-600 hover:bg-rose-700'
              : 'bg-[#5367E8] hover:bg-[#4255D6]'
          }`}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
