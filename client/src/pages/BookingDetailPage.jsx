import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { getBooking, approveBooking, rejectBooking, cancelBooking } from '../api/bookings.js';
import { useFetch } from '../hooks/useFetch.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Spinner from '../components/common/Spinner.jsx';
import ErrorState from '../components/common/ErrorState.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';
import PageHeader from '../components/common/PageHeader.jsx';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import RejectDialog from '../components/common/RejectDialog.jsx';
import Alert from '../components/common/Alert.jsx';
import CancelDialog from '../components/common/CancelDialog.jsx';

export default function BookingDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();
  const { data: booking, loading, error, refetch } = useFetch(() => getBooking(id), [id]);
  const [approveOpen, setApproveOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error.message} retry={refetch} />;
  async function runAction(action, onSuccess) {
    setBusy(true);
    setActionError('');
    try { await action(); onSuccess(); window.dispatchEvent(new CustomEvent('venuedesk:refreshPending')); showToast({ type: 'success', message: 'Booking updated' }); refetch(); }
    catch (error) { setActionError(error.message); showToast({ type: 'error', message: error.message }); }
    finally { setBusy(false); }
  }
  const owner = booking.requestedBy?.id === user.id;
  const canCancel = ['pending', 'approved'].includes(booking.status) && new Date(booking.startAt).getTime() > Date.now() && (owner || user.role === 'coordinator');
  return (
    <div className="page">
      <PageHeader title={booking.title} actions={<StatusBadge status={booking.status} />} />
      {actionError && <Alert>{actionError}</Alert>}
      <div className="detail-grid">
        <section className="card"><h2>Booking details</h2><dl><dt>Venue</dt><dd>{booking.venue?.name}</dd><dt>Location</dt><dd>{booking.venue?.location}</dd><dt>Date</dt><dd>{booking.date}</dd><dt>Time</dt><dd>{booking.startTime}–{booking.endTime}</dd><dt>Attendees</dt><dd>{booking.attendees}</dd><dt>Purpose</dt><dd>{booking.purpose || '—'}</dd></dl></section>
        <section className="card"><h2>Requester</h2><dl><dt>Name</dt><dd>{booking.requestedBy?.name}</dd>{user.role === 'coordinator' && <><dt>Email</dt><dd>{booking.requestedBy?.email}</dd></>}</dl></section>
      </div>
      <section className="card"><h2>Equipment</h2>{booking.equipment?.length ? <table><thead><tr><th>Item</th><th>Quantity</th></tr></thead><tbody>{booking.equipment.map((line) => <tr key={line.item?.id}><td>{line.item?.name}</td><td>{line.quantity}</td></tr>)}</tbody></table> : <p>No equipment requested.</p>}</section>
      {booking.decisionNote && <section className="card"><h2>Decision</h2><p>{booking.decisionNote}</p></section>}
      <div className="detail-actions">
        {user.role === 'coordinator' && booking.status === 'pending' && <>
          <button type="button" className="button" onClick={() => setApproveOpen(true)}>Approve</button>
          <button type="button" className="button danger" onClick={() => setRejectOpen(true)}>Reject</button>
        </>}
        {canCancel && <button type="button" className="button danger" onClick={() => setCancelOpen(true)}>Cancel</button>}
      </div>
      <ConfirmDialog open={approveOpen} title="Approve booking" message="Approve this booking?" confirmLabel="Approve" busy={busy} onConfirm={() => runAction(() => approveBooking(id, {}), () => setApproveOpen(false)).then(() => setApproveOpen(false))} onClose={() => setApproveOpen(false)} />
      <RejectDialog open={rejectOpen} busy={busy} onConfirm={(note) => runAction(() => rejectBooking(id, { note }), () => setRejectOpen(false))} onClose={() => setRejectOpen(false)} />
      <CancelDialog open={cancelOpen} busy={busy} requiresNote={user.role === 'coordinator' && !owner} onConfirm={(body) => runAction(() => cancelBooking(id, body), () => setCancelOpen(false))} onClose={() => setCancelOpen(false)} />
    </div>
  );
}
