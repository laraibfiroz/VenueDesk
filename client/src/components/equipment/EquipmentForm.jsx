import React, { useEffect, useRef, useState } from 'react';
import FormField from '../common/FormField.jsx';

export default function EquipmentForm({ open, item, busy, onSubmit, onClose }) {
  const ref = useRef(null);
  const [values, setValues] = useState({ name: '', description: '', totalQuantity: 0, isActive: true });
  const [errors, setErrors] = useState({});
  useEffect(() => { setValues(item ? { ...item } : { name: '', description: '', totalQuantity: 0, isActive: true }); }, [item, open]);
  useEffect(() => {
    if (open && ref.current && !ref.current.open) ref.current.showModal();
    if (!open && ref.current?.open) ref.current.close();
  }, [open]);
  function submit(event) {
    event.preventDefault();
    const next = {};
    if (values.name.trim().length < 2) next.name = 'Name must be at least 2 characters.';
    if (!Number.isInteger(Number(values.totalQuantity)) || Number(values.totalQuantity) < 0 || Number(values.totalQuantity) > 1000) next.totalQuantity = 'Enter a quantity from 0 to 1000.';
    setErrors(next);
    if (Object.keys(next).length) return;
    onSubmit({ name: values.name.trim(), description: values.description.trim(), totalQuantity: Number(values.totalQuantity), isActive: values.isActive });
  }
  return (
    <dialog ref={ref} className="dialog" onCancel={(event) => { event.preventDefault(); if (!busy) onClose(); }}>
      <form onSubmit={submit}>
        <h2>{item ? 'Edit equipment' : 'Add equipment'}</h2>
        <FormField id="equipment-name" label="Name" error={errors.name}><input value={values.name} onChange={(event) => setValues({ ...values, name: event.target.value })} /></FormField>
        <FormField id="equipment-description" label="Description"><textarea value={values.description || ''} onChange={(event) => setValues({ ...values, description: event.target.value })} /></FormField>
        <FormField id="equipment-total" label="Total quantity" error={errors.totalQuantity}><input type="number" min="0" max="1000" value={values.totalQuantity} onChange={(event) => setValues({ ...values, totalQuantity: event.target.value })} /></FormField>
        {item && <label className="check-label"><input type="checkbox" checked={values.isActive} onChange={(event) => setValues({ ...values, isActive: event.target.checked })} /> Active</label>}
        <div className="dialog-actions">
          <button type="button" className="button secondary" disabled={busy} onClick={onClose}>Cancel</button>
          <button type="submit" className="button" disabled={busy}>{busy ? 'Please wait…' : 'Save equipment'}</button>
        </div>
      </form>
    </dialog>
  );
}
