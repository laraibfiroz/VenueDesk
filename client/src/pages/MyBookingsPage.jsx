import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { listBookings, cancelBooking } from '../api/bookings.js';
import { useFetch } from '../hooks/useFetch.js';
import { useAuth } from '../context/AuthContext.jsx';
import PageHeader from '../components/common/PageHeader.jsx';
import BookingRow from '../components/bookings/BookingRow.jsx';
import Pagination from '../components/common/Pagination.jsx';
import Spinner from '../components/common/Spinner.jsx';
import ErrorState from '../components/common/ErrorState.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import { useToast } from '../context/ToastContext.jsx';

export default function MyBookingsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [status, setStatus] = useState(searchParams.get('status') || '');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [busy, setBusy] = useState(false);
  const fetcher = useFetch(() => listBookings({ status: status || undefined, search: search || undefined, mine: 'true', page, limit: 10, sort: '-createdAt' }), [status, search, page]);
  function changeStatus(value) {
    setStatus(value);
    setPage(1);
    setSearchParams(value ? { status: value } : {});
  }
  function confirmCancel() {
    setBusy(true);
    cancelBooking(cancelTarget.id, {}).then(() => {
      showToast({ type: 'success', message: 'Booking cancelled' });
      setCancelTarget(null);
      fetcher.refetch();
    }).catch((error) => showToast({ type: 'error', message: error.message })).finally(() => setBusy(false));
  }
  const canCancel = (booking) => ['pending', 'approved'].includes(booking.status) && new Date(booking.startAt).getTime() > Date.now();
  return (
    <div className="page">
      <PageHeader title="My bookings" actions={<Link className="button" to="/book">New booking</Link>} />
      <div className="status-tabs" role="tablist">
        {[['', 'All'], ['pending', 'Pending'], ['approved', 'Approved'], ['rejected', 'Rejected'], ['cancelled', 'Cancelled']].map(([value, label]) =>
          <button type="button" role="tab" aria-selected={status === value} className={status === value ? 'active' : ''} key={value} onClick={() => changeStatus(value)}>{label}</button>
        )}
      </div>
      <label className="search-label">Search title<input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></label>
      {fetcher.loading ? <Spinner /> : fetcher.error ? <ErrorState message={fetcher.error.message} retry={fetcher.refetch} /> : fetcher.data?.data?.length ? (
        <>
          <div className="booking-list">{fetcher.data.data.map((booking) => <BookingRow key={booking.id} booking={booking} canCancel={canCancel(booking)} onCancel={setCancelTarget} />)}</div>
          <Pagination pagination={fetcher.data.pagination} onChange={setPage} />
        </>
      ) : <EmptyState title={search || status ? 'No bookings match your filters' : 'No bookings yet'} message="Create a request for a venue and equipment." action={<Link className="button" to="/book">New booking</Link>} />}
      <ConfirmDialog open={Boolean(cancelTarget)} title="Cancel booking" message="Are you sure you want to cancel this booking?" confirmLabel="Cancel booking" danger busy={busy} onConfirm={confirmCancel} onClose={() => setCancelTarget(null)} />
    </div>
  );
}
