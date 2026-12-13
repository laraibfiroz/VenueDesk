import React, { useEffect, useRef, useState } from 'react';

export default function RejectDialog({ open, busy, onConfirm, onClose }) {
  const ref = useRef(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    if (open && ref.current && !ref.current.open) ref.current.showModal();
    if (!open && ref.current?.open) ref.current.close();
  }, [open]);
  function submit() {
    if (note.trim().length < 3) { setError('Enter a note of at least 3 characters.'); return; }
    onConfirm(note.trim());
  }
  return (
    <dialog ref={ref} className="dialog" onCancel={(event) => { event.preventDefault(); if (!busy) onClose(); }}>
      <h2>Reject booking</h2>
      <label htmlFor="reject-note">Reason</label>
      <textarea id="reject-note" value={note} onChange={(event) => { setNote(event.target.value); setError(''); }} aria-invalid={Boolean(error)} />
      {error && <p className="field-error" role="alert">{error}</p>}
      <div className="dialog-actions">
        <button type="button" className="button secondary" disabled={busy} onClick={onClose}>Cancel</button>
        <button type="button" className="button danger" disabled={busy} onClick={submit}>{busy ? 'Please wait…' : 'Reject'}</button>
      </div>
    </dialog>
  );
}
