import React from 'react';
import { Link } from 'react-router-dom';
import StatusBadge from '../common/StatusBadge.jsx';

export default function BookingRow({ booking, onCancel, canCancel }) {
  return (
    <article className="booking-row">
      <div>
        <h3><Link to={`/bookings/${booking.id}`}>{booking.title}</Link></h3>
        <p>{booking.venue?.name} · {booking.date} · {booking.startTime}–{booking.endTime}</p>
        <div className="equipment-chips">
          {(booking.equipment || []).map((line) => <span className="chip" key={line.item?.id || line.item}>{line.item?.name || 'Equipment'} ×{line.quantity}</span>)}
        </div>
        {booking.decisionNote && <p className="decision-note">Note: {booking.decisionNote}</p>}
      </div>
      <div className="booking-row-actions">
        <StatusBadge status={booking.status} />
        <Link className="button secondary" to={`/bookings/${booking.id}`}>View</Link>
        {canCancel && <button type="button" className="button danger" onClick={() => onCancel(booking)}>Cancel</button>}
      </div>
    </article>
  );
}
