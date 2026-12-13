import React, { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { getVenue, getVenueAvailability } from '../api/venues.js';
import { useFetch } from '../hooks/useFetch.js';
import { useAuth } from '../context/AuthContext.jsx';
import Spinner from '../components/common/Spinner.jsx';
import ErrorState from '../components/common/ErrorState.jsx';
import PageHeader from '../components/common/PageHeader.jsx';
import DayTimeline from '../components/venues/DayTimeline.jsx';
import { todayString } from '../utils/time.js';

export default function VenueDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [date, setDate] = useState(searchParams.get('date') || todayString());
  const venueFetch = useFetch(() => getVenue(id), [id]);
  const availabilityFetch = useFetch(() => getVenueAvailability(id, date), [id, date]);
  if (venueFetch.loading || availabilityFetch.loading) return <Spinner />;
  if (venueFetch.error) return <ErrorState message={venueFetch.error.message} retry={venueFetch.refetch} />;
  if (availabilityFetch.error) return <ErrorState message={availabilityFetch.error.message} retry={availabilityFetch.refetch} />;
  const venue = venueFetch.data;
  const availability = availabilityFetch.data;
  function changeDate(event) {
    setDate(event.target.value);
    setSearchParams({ date: event.target.value });
  }
  return (
    <div className="page">
      <PageHeader title={venue.name} subtitle={venue.location} actions={venue.isActive && <Link className="button" to={`/book?venueId=${venue.id}&date=${date}`}>Book this venue</Link>} />
      <div className="venue-facts"><span>Capacity {venue.capacity}</span><span>Open {venue.openTime}–{venue.closeTime}</span>{(venue.facilities || []).map((item) => <span className="chip" key={item}>{item}</span>)}</div>
      <label className="date-label">Date<input type="date" value={date} onChange={changeDate} /></label>
      <DayTimeline openTime={venue.openTime} closeTime={venue.closeTime} approved={availability.approved} myPending={availability.myPending} />
      <section>
        <h2>Booked today</h2>
        {availability.approved.length ? availability.approved.map((item) => <div className="list-card" key={item.id}><strong>{item.title}</strong><span>{item.startTime}–{item.endTime}</span></div>) : <p>No approved bookings.</p>}
      </section>
      <section>
        <h2>Free slots</h2>
        <div className="free-slots">
          {availability.freeSlots.map((slot) => (
            <Link key={`${slot.startTime}-${slot.endTime}`} className="chip free-slot" to={`/book?venueId=${venue.id}&date=${date}&startTime=${slot.startTime}&endTime=${slot.endTime}`}>
              {slot.startTime}–{slot.endTime}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
