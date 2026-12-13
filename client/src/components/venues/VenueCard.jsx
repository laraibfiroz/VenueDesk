import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Users } from 'lucide-react';

export default function VenueCard({ venue }) {
  return (
    <article className={`venue-card ${!venue.isActive ? 'inactive' : ''}`}>
      <div>
        <h2>{venue.name}</h2>
        <p className="venue-location"><MapPin size={16} /> {venue.location}</p>
        <span className="chip"><Users size={14} /> Capacity {venue.capacity}</span>
        {!venue.isActive && <span className="chip cancelled-chip">Inactive</span>}
      </div>
      <div className="facility-chips">
        {(venue.facilities || []).map((facility) => <span className="chip" key={facility}>{facility}</span>)}
      </div>
      <p>Open {venue.openTime}–{venue.closeTime}</p>
      <div className="card-actions">
        <Link className="button secondary" to={`/venues/${venue.id}`}>Check availability</Link>
        {venue.isActive && <Link className="button" to={`/book?venueId=${venue.id}`}>Book</Link>}
      </div>
    </article>
  );
}
