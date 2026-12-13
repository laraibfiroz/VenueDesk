import React, { useState } from 'react';
import { listBookings, approveBooking, rejectBooking, cancelBooking } from '../api/bookings.js';
import { listVenues } from '../api/venues.js';
import { useFetch } from '../hooks/useFetch.js';
import { useToast } from '../context/ToastContext.jsx';
import PageHeader from '../components/common/PageHeader.jsx';
import BookingFilters from '../components/bookings/BookingFilters.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';
import Spinner from '../components/common/Spinner.jsx';
import ErrorState from '../components/common/ErrorState.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import RejectDialog from '../components/common/RejectDialog.jsx';
import Pagination from '../components/common/Pagination.jsx';

export default function CoordinatorQueuePage() {
  const { showToast } = useToast();
  const [filters, setFilters] = useState({ status: 'pending', sort: 'startAt', page: 1 });
  const [approveTarget, setApproveTarget] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [busy, setBusy] = useState(false);
  const [rowError, setRowError] = useState({});
  const venuesFetch = useFetch(() => listVenues({ includeInactive: 'true' }), []);
  const bookingsFetch = useFetch(() => listBookings({ ...filters, limit: 10, sort: 'startAt' }), [JSON.stringify(filters)]);
  function updateFilters(next) { setFilters({ ...next, page: 1 }); }
  async function approve() {
    setBusy(true);
    try {
      await approveBooking(approveTarget.id, {});
      showToast({ type: 'success', message: 'Booking approved' });
      setApproveTarget(null);
      setRowError((old) => ({ ...old, [approveTarget.id]: undefined }));
      window.dispatchEvent(new CustomEvent('venuedesk:refreshPending'));
      bookingsFetch.refetch();
    } catch (error) {
      setRowError((old) => ({ ...old, [approveTarget.id]: error.message }));
      showToast({ type: 'error', message: error.message });
      setApproveTarget(null);
      bookingsFetch.refetch();
    } finally { setBusy(false); }
  }
  async function reject(note) {
    setBusy(true);
    try {
      await rejectBooking(rejectTarget.id, { note });
      showToast({ type: 'success', message: 'Booking rejected' });
      setRejectTarget(null);
      window.dispatchEvent(new CustomEvent('venuedesk:refreshPending'));
      bookingsFetch.refetch();
    } catch (error) {
      setRowError((old) => ({ ...old, [rejectTarget.id]: error.message }));
      showToast({ type: 'error', message: error.message });
    } finally { setBusy(false); }
  }
  return (
    <div className="page">
      <PageHeader title="Booking queue" />
      <BookingFilters value={filters} venues={venuesFetch.data || []} onChange={updateFilters} />
      {bookingsFetch.loading ? <Spinner /> : bookingsFetch.error ? <ErrorState message={bookingsFetch.error.message} retry={bookingsFetch.refetch} /> : bookingsFetch.data?.data?.length ? (
        <>
          <div className="queue-desktop">
            <table>
              <thead><tr><th>Title</th><th>Requester</th><th>Venue</th><th>Date & time</th><th>Attendees</th><th>Equipment</th><th>Actions</th></tr></thead>
              <tbody>
                {bookingsFetch.data.data.map((booking) => (
                  <tr key={booking.id}>
                    <td><strong>{booking.title}</strong>{rowError[booking.id] && <div className="row-error" role="alert">{rowError[booking.id]}</div>}</td>
                    <td>{booking.requestedBy?.name}<br /><small>{booking.requestedBy?.email}</small></td>
                    <td>{booking.venue?.name}</td>
                    <td>{booking.date}<br />{booking.startTime}–{booking.endTime}</td>
                    <td>{booking.attendees}</td>
                    <td>{booking.equipment?.map((line) => `${line.item?.name} ×${line.quantity}`).join(', ') || '—'}</td>
                    <td>{booking.status === 'pending' ? <><button type="button" className="button" onClick={() => setApproveTarget(booking)}>Approve</button><button type="button" className="button danger" onClick={() => setRejectTarget(booking)}>Reject</button></> : <StatusBadge status={booking.status} />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="queue-mobile">
            {bookingsFetch.data.data.map((booking) => (
              <article className="booking-row" key={booking.id}>
                <h3>{booking.title}</h3><StatusBadge status={booking.status} />
                <p>{booking.requestedBy?.name} · {booking.requestedBy?.email}</p><p>{booking.venue?.name}</p><p>{booking.date} · {booking.startTime}–{booking.endTime}</p>
                {rowError[booking.id] && <div className="row-error" role="alert">{rowError[booking.id]}</div>}
                {booking.status === 'pending' && <div className="card-actions"><button type="button" className="button" onClick={() => setApproveTarget(booking)}>Approve</button><button type="button" className="button danger" onClick={() => setRejectTarget(booking)}>Reject</button></div>}
              </article>
            ))}
          </div>
          <Pagination pagination={bookingsFetch.data.pagination} onChange={(page) => setFilters((old) => ({ ...old, page }))} />
        </>
      ) : <EmptyState title="No bookings match these filters" />}
      <ConfirmDialog open={Boolean(approveTarget)} title="Approve booking" message={`Approve ${approveTarget?.title || 'this booking'}?`} confirmLabel="Approve" busy={busy} onConfirm={approve} onClose={() => setApproveTarget(null)} />
      <RejectDialog open={Boolean(rejectTarget)} busy={busy} onConfirm={reject} onClose={() => setRejectTarget(null)} />
    </div>
  );
}
