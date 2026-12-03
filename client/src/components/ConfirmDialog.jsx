import { useEffect, useRef } from 'react';

export default function ConfirmDialog({
  open,
  title = 'Delete reading?',
  message = 'This action cannot be undone.',
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  loading = false,
  onConfirm,
  onCancel,
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleCancelEvent = (e) => {
    e.preventDefault();
    if (!loading) {
      onCancel();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="sweety-dialog"
      aria-labelledby="confirm-dialog-title"
      onCancel={handleCancelEvent}
    >
      <div className="dialog-inner">
        <div className="dialog-header">
          <h1 id="confirm-dialog-title" className="dialog-title">
            {title}
          </h1>
        </div>
        <p style={{ margin: 0, color: 'var(--slate-600)' }}>{message}</p>

        <div className="dialog-footer">
          <button
            type="button"
            className="btn btn-secondary"
            autoFocus
            disabled={loading}
            onClick={onCancel}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className="btn btn-danger"
            disabled={loading}
            onClick={onConfirm}
          >
            {loading && <span className="spinner" aria-hidden="true" />}
            {loading ? 'Deleting...' : confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
