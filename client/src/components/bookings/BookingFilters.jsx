import React from 'react';

export default function BookingFilters({ value, venues = [], onChange }) {
  function update(field, next) { onChange({ ...value, [field]: next }); }
  return (
    <div className="filter-grid">
      <label>Status<select value={value.status || 'pending'} onChange={(event) => update('status', event.target.value)}><option value="">All</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option><option value="cancelled">Cancelled</option></select></label>
      <label>Venue<select value={value.venueId || ''} onChange={(event) => update('venueId', event.target.value)}><option value="">All venues</option>{venues.map((venue) => <option key={venue.id} value={venue.id}>{venue.name}</option>)}</select></label>
      <label>From<input type="date" value={value.dateFrom || ''} onChange={(event) => update('dateFrom', event.target.value)} /></label>
      <label>To<input type="date" value={value.dateTo || ''} onChange={(event) => update('dateTo', event.target.value)} /></label>
      <label>Search<input value={value.search || ''} onChange={(event) => update('search', event.target.value)} placeholder="Booking title" /></label>
    </div>
  );
}
