import React, { useEffect, useRef, useState } from 'react';
import FormField from '../common/FormField.jsx';

const empty = { name: '', location: '', capacity: 1, description: '', facilities: '', openTime: '08:00', closeTime: '20:00', isActive: true };

export default function VenueForm({ open, venue, busy, onSubmit, onClose }) {
  const ref = useRef(null);
  const [values, setValues] = useState(empty);
  const [errors, setErrors] = useState({});
  useEffect(() => {
    if (venue) setValues({ ...venue, facilities: (venue.facilities || []).join(', '), capacity: venue.capacity });
    else setValues(empty);
  }, [venue, open]);
  useEffect(() => {
    if (open && ref.current && !ref.current.open) ref.current.showModal();
    if (!open && ref.current?.open) ref.current.close();
  }, [open]);
  function update(field, value) { setValues((old) => ({ ...old, [field]: value })); setErrors((old) => ({ ...old, [field]: undefined })); }
  function submit(event) {
    event.preventDefault();
    const next = {};
    if (values.name.trim().length < 2) next.name = 'Name must be at least 2 characters.';
    if (values.location.trim().length < 2) next.location = 'Location must be at least 2 characters.';
    if (!Number.isInteger(Number(values.capacity)) || Number(values.capacity) < 1) next.capacity = 'Capacity must be at least 1.';
    if (values.closeTime <= values.openTime) next.closeTime = 'Close time must be later than open time.';
    setErrors(next);
    if (Object.keys(next).length) return;
    onSubmit({
      name: values.name.trim(),
      location: values.location.trim(),
      capacity: Number(values.capacity),
      description: values.description.trim(),
      facilities: values.facilities.split(',').map((item) => item.trim()).filter(Boolean),
      openTime: values.openTime,
      closeTime: values.closeTime,
      isActive: values.isActive
    });
  }
  return (
    <dialog ref={ref} className="dialog wide-dialog" onCancel={(event) => { event.preventDefault(); if (!busy) onClose(); }}>
      <form onSubmit={submit}>
        <h2>{venue ? 'Edit venue' : 'Add venue'}</h2>
        <FormField id="venue-name" label="Name" error={errors.name}><input value={values.name} onChange={(event) => update('name', event.target.value)} /></FormField>
        <FormField id="venue-location" label="Location" error={errors.location}><input value={values.location} onChange={(event) => update('location', event.target.value)} /></FormField>
        <FormField id="venue-capacity" label="Capacity" error={errors.capacity}><input type="number" min="1" value={values.capacity} onChange={(event) => update('capacity', event.target.value)} /></FormField>
        <FormField id="venue-description" label="Description"><textarea value={values.description} onChange={(event) => update('description', event.target.value)} /></FormField>
        <FormField id="venue-facilities" label="Facilities" hint="Comma-separated"><input value={values.facilities} onChange={(event) => update('facilities', event.target.value)} /></FormField>
        <div className="form-grid">
          <FormField id="venue-open" label="Open time"><input type="time" step="1800" value={values.openTime} onChange={(event) => update('openTime', event.target.value)} /></FormField>
          <FormField id="venue-close" label="Close time" error={errors.closeTime}><input type="time" step="1800" value={values.closeTime} onChange={(event) => update('closeTime', event.target.value)} /></FormField>
        </div>
        {venue && <label className="check-label"><input type="checkbox" checked={values.isActive} onChange={(event) => update('isActive', event.target.checked)} /> Active</label>}
        <div className="dialog-actions">
          <button type="button" className="button secondary" disabled={busy} onClick={onClose}>Cancel</button>
          <button type="submit" className="button" disabled={busy}>{busy ? 'Please wait…' : 'Save venue'}</button>
        </div>
      </form>
    </dialog>
  );
}
