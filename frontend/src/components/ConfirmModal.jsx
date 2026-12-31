import { useEffect, useState } from 'react';
import { CloseIcon } from './Icons';

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  confirmVariant = 'primary',
  cancelLabel = 'Cancel',
  showNoteInput = false,
  noteLabel = 'Optional note',
  notePlaceholder = 'Add a message...',
  noteRequired = false,
  loading = false,
  onConfirm,
  onCancel,
}) {
  const [note, setNote] = useState('');
  const [noteError, setNoteError] = useState('');

  useEffect(() => {
    if (open) {
      setNote('');
      setNoteError('');
    }
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !loading) onCancel?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, loading, onCancel]);

  if (!open) return null;

  const handleConfirm = () => {
    if (noteRequired && note.trim().length < 3) {
      setNoteError('Please enter at least 3 characters.');
      return;
    }
    onConfirm?.(note.trim());
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      onClick={() => {
        if (!loading) onCancel?.();
      }}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 id="confirm-modal-title">{title}</h3>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close modal"
            disabled={loading}
            onClick={onCancel}
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <p className="modal-description">{description}</p>

        {showNoteInput && (
          <div className="form-field" style={{ marginBottom: '1rem' }}>
            <label htmlFor="confirm-modal-note">{noteLabel}</label>
            <textarea
              id="confirm-modal-note"
              rows={3}
              className="form-input"
              placeholder={notePlaceholder}
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                if (noteError) setNoteError('');
              }}
            />
            {noteError && <p className="field-error">{noteError}</p>}
          </div>
        )}

        <div className="modal-actions">
          <button type="button" className="btn btn-outline" disabled={loading} onClick={onCancel}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`btn btn-${confirmVariant}`}
            disabled={loading}
            onClick={handleConfirm}
          >
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
