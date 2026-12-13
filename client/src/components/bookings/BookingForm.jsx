import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import FormField from '../common/FormField.jsx';
import Alert from '../common/Alert.jsx';
import EquipmentPicker from '../equipment/EquipmentPicker.jsx';
import { listVenues, getVenueAvailability } from '../../api/venues.js';
import { getEquipmentAvailability } from '../../api/equipment.js';
import { createBooking } from '../../api/bookings.js';
import { useConfig } from '../../context/ConfigContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { validateBooking } from '../../utils/validators.js';
import { todayString, addDays, timeOptions } from '../../utils/time.js';

export default function BookingForm({ initial = {} }) {
  const navigate = useNavigate();
  const config = useConfig();
  const { showToast } = useToast();
  const [venues, setVenues] = useState([]);
  const [equipment, setEquipment] = useState([]);
  const [equipmentLoading, setEquipmentLoading] = useState(false);
  const [values, setValues] = useState({
    venueId: initial.venueId || '',
    date: initial.date || todayString(),
    startTime: initial.startTime || '',
    endTime: initial.endTime || '',
    title: '',
    purpose: '',
    attendees: 1
  });
  const [quantities, setQuantities] = useState({});
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [slotState, setSlotState] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    listVenues({}).then(setVenues).catch(() => setServerError({ message: 'Unable to load venues.' }));
  }, []);
  const venue = venues.find((item) => item.id === values.venueId);
  const startOptions = venue ? timeOptions(venue.openTime, venue.closeTime) : [];
  const endOptions = venue && values.startTime
    ? timeOptions(values.startTime, venue.closeTime).filter((time) => time > values.startTime)
    : [];

  useEffect(() => {
    if (!venue || !values.date || !values.startTime || !values.endTime) {
      setSlotState(null);
      setEquipment([]);
      setEquipmentLoading(false);
      return;
    }
    let active = true;
    setSlotState(null);
    setEquipment([]);
    setEquipmentLoading(true);
    Promise.all([
      getVenueAvailability(venue.id, values.date),
      getEquipmentAvailability({ date: values.date, startTime: values.startTime, endTime: values.endTime })
    ]).then(([availability, equipmentRows]) => {
      if (!active) return;
      const conflict = availability.approved.find((item) =>
        values.startTime < item.endTime && values.endTime > item.startTime
      );
      setSlotState(conflict
        ? { type: 'warning', message: `Overlaps an approved booking: ${conflict.title} ${conflict.startTime}–${conflict.endTime}` }
        : { type: 'success', message: 'This slot is free' });
      setEquipment(equipmentRows);
    }).catch(() => {
      if (active) setSlotState(null);
    }).finally(() => {
      if (active) setEquipmentLoading(false);
    });
    return () => { active = false; };
  }, [venue?.id, values.date, values.startTime, values.endTime]);

  function update(field, value) {
    setValues((old) => ({ ...old, [field]: value }));
    setErrors((old) => ({ ...old, [field]: undefined }));
  }

  function submit(event) {
    event.preventDefault();
    const next = validateBooking(values, venue, config);
    setErrors(next);
    setServerError(null);
    if (Object.keys(next).length) {
      const first = Object.keys(next)[0];
      document.getElementById(`booking-${first}`)?.focus();
      return;
    }
    setBusy(true);
    const equipmentLines = Object.entries(quantities)
      .filter(([, quantity]) => quantity > 0)
      .map(([equipmentId, quantity]) => ({ equipmentId, quantity }));
    createBooking({
      ...values,
      attendees: Number(values.attendees),
      equipment: equipmentLines
    }).then(() => {
      showToast({ type: 'success', message: 'Request sent for approval' });
      navigate('/my-bookings');
    }).catch((error) => {
      setServerError(error);
      if (error.details && Array.isArray(error.details)) {
        const fieldErrors = {};
        error.details.forEach((detail) => { fieldErrors[detail.field] = detail.message; });
        setErrors(fieldErrors);
      }
    }).finally(() => setBusy(false));
  }

  const maxDate = config ? addDays(todayString(), config.maxAdvanceDays) : '';

  return (
    <form className="booking-form card" onSubmit={submit} noValidate>
      {serverError && (
        <Alert>
          {serverError.message}
          {serverError.code === 'BOOKING_OVERLAP' && serverError.details?.conflicts?.map((item) => (
            <div key={item.id}>{item.title}: {item.date} {item.startTime}–{item.endTime}</div>
          ))}
          {serverError.code === 'EQUIPMENT_UNAVAILABLE' && serverError.details?.items?.map((item) => (
            <div key={item.equipmentId}>{item.name}: requested {item.requested}, available {item.available}</div>
          ))}
        </Alert>
      )}
      <div className="form-grid">
        <FormField id="booking-venueId" label="Venue" error={errors.venueId}>
          <select value={values.venueId} onChange={(event) => update('venueId', event.target.value)}>
            <option value="">Choose a venue</option>
            {venues.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </FormField>
        <FormField id="booking-date" label="Date" hint={venue ? `Venue hours ${venue.openTime}–${venue.closeTime}` : undefined} error={errors.date}>
          <input type="date" min={todayString()} max={maxDate} value={values.date} onChange={(event) => update('date', event.target.value)} />
        </FormField>
        <FormField id="booking-startTime" label="Start time" error={errors.startTime}>
          <select value={values.startTime} onChange={(event) => { update('startTime', event.target.value); update('endTime', ''); }}>
            <option value="">Choose time</option>
            {startOptions.map((time) => <option key={time} value={time}>{time}</option>)}
          </select>
        </FormField>
        <FormField id="booking-endTime" label="End time" error={errors.endTime}>
          <select value={values.endTime} onChange={(event) => update('endTime', event.target.value)}>
            <option value="">Choose time</option>
            {endOptions.map((time) => <option key={time} value={time}>{time}</option>)}
          </select>
        </FormField>
      </div>
      {slotState && <Alert type={slotState.type === 'success' ? 'success' : 'warning'}>{slotState.message}</Alert>}
      <FormField id="booking-title" label="Title" error={errors.title}><input value={values.title} onChange={(event) => update('title', event.target.value)} /></FormField>
      <FormField id="booking-purpose" label="Purpose" hint={`${values.purpose.length}/500`} error={errors.purpose}>
        <textarea value={values.purpose} onChange={(event) => update('purpose', event.target.value)} />
      </FormField>
      <FormField id="booking-attendees" label="Attendees" hint={venue ? `Capacity: ${venue.capacity}` : undefined} error={errors.attendees}>
        <input type="number" min="1" value={values.attendees} onChange={(event) => update('attendees', event.target.value)} />
      </FormField>
      {venue && values.date && values.startTime && values.endTime && equipmentLoading && (
        <p role="status">Checking equipment availability…</p>
      )}
      {venue && values.date && values.startTime && values.endTime && slotState && !equipmentLoading && (
        <div>
          <h2>Equipment</h2>
          <EquipmentPicker items={equipment} quantities={quantities} onChange={(id, quantity) => setQuantities((old) => ({ ...old, [id]: quantity }))} />
        </div>
      )}
      <div className="form-actions">
        <button type="submit" className="button" disabled={busy}>{busy ? 'Sending…' : 'Request booking'}</button>
      </div>
    </form>
  );
}
