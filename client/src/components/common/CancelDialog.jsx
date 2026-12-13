import React, { useEffect, useId, useRef, useState } from 'react';

export default function CancelDialog({ open, busy, requiresNote = false, onConfirm, onClose }) {
  const ref = useRef(null);
  const titleId = useId();
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    if (open && ref.current && !ref.current.open) ref.current.showModal();
    if (!open && ref.current?.open) ref.current.close();
  }, [open]);
  function submit() {
    if (requiresNote && note.trim().length < 3) {
      setError('Enter a cancellation note of at least 3 characters.');
      return;
    }
    onConfirm(requiresNote ? { note: note.trim() } : {});
  }
  return (
    <dialog ref={ref} className="dialog" aria-labelledby={titleId} onCancel={(event) => { event.preventDefault(); if (!busy) onClose(); }}>
      <h2 id={titleId}>Cancel booking</h2>
      {requiresNote && (
        <>
          <label htmlFor="cancel-note">Cancellation note</label>
          <textarea id="cancel-note" value={note} onChange={(event) => { setNote(event.target.value); setError(''); }} aria-invalid={Boolean(error)} />
          {error && <p className="field-error" role="alert">{error}</p>}
        </>
      )}
      <div className="dialog-actions">
        <button type="button" className="button secondary" disabled={busy} onClick={onClose}>Keep booking</button>
        <button type="button" className="button danger" disabled={busy} onClick={submit}>{busy ? 'Please wait…' : 'Cancel booking'}</button>
      </div>
    </dialog>
  );
}
