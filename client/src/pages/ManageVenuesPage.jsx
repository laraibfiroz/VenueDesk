import React, { useState } from 'react';
import { listVenues, createVenue, updateVenue, deleteVenue } from '../api/venues.js';
import { useFetch } from '../hooks/useFetch.js';
import { useToast } from '../context/ToastContext.jsx';
import PageHeader from '../components/common/PageHeader.jsx';
import VenueForm from '../components/venues/VenueForm.jsx';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import Spinner from '../components/common/Spinner.jsx';
import ErrorState from '../components/common/ErrorState.jsx';
import EmptyState from '../components/common/EmptyState.jsx';

export default function ManageVenuesPage() {
  const { showToast } = useToast();
  const fetcher = useFetch(() => listVenues({ includeInactive: 'true' }), []);
  const [formOpen, setFormOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const [target, setTarget] = useState(null);
  const [busy, setBusy] = useState(false);
  function openAdd() { setSelected(null); setFormOpen(true); }
  function submit(body) {
    setBusy(true);
    const action = selected ? updateVenue(selected.id, body) : createVenue(body);
    action.then(() => {
      showToast({ type: 'success', message: selected ? 'Venue updated' : 'Venue added' });
      setFormOpen(false);
      fetcher.refetch();
    }).catch((error) => showToast({ type: 'error', message: error.message })).finally(() => setBusy(false));
  }
  function toggleActive() {
    setBusy(true);
    const action = target.isActive ? deleteVenue(target.id) : updateVenue(target.id, { isActive: true });
    action.then(() => {
      showToast({ type: 'success', message: target.isActive ? 'Venue deactivated' : 'Venue reactivated' });
      setTarget(null);
      fetcher.refetch();
    }).catch((error) => showToast({ type: 'error', message: error.message })).finally(() => setBusy(false));
  }
  return (
    <div className="page">
      <PageHeader title="Manage venues" actions={<button type="button" className="button" onClick={openAdd}>Add venue</button>} />
      {fetcher.loading ? <Spinner /> : fetcher.error ? <ErrorState message={fetcher.error.message} retry={fetcher.refetch} /> : fetcher.data?.length ? (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Location</th><th>Capacity</th><th>Hours</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>{fetcher.data.map((venue) => (
              <tr key={venue.id} className={!venue.isActive ? 'inactive-row' : ''}>
                <td>{venue.name}</td><td>{venue.location}</td><td>{venue.capacity}</td><td>{venue.openTime}–{venue.closeTime}</td><td>{venue.isActive ? 'Active' : 'Inactive'}</td>
                <td><button type="button" className="button secondary" onClick={() => { setSelected(venue); setFormOpen(true); }}>Edit</button><button type="button" className={`button ${venue.isActive ? 'danger' : 'secondary'}`} onClick={() => setTarget(venue)}>{venue.isActive ? 'Deactivate' : 'Reactivate'}</button></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      ) : <EmptyState title="No venues" />}
      <VenueForm open={formOpen} venue={selected} busy={busy} onSubmit={submit} onClose={() => setFormOpen(false)} />
      <ConfirmDialog open={Boolean(target)} title={target?.isActive ? 'Deactivate venue' : 'Reactivate venue'} message={target ? `${target.isActive ? 'Deactivate' : 'Reactivate'} ${target.name}?` : ''} confirmLabel={target?.isActive ? 'Deactivate' : 'Reactivate'} danger={target?.isActive} busy={busy} onConfirm={toggleActive} onClose={() => setTarget(null)} />
    </div>
  );
}
