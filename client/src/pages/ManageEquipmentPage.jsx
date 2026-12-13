import React, { useState } from 'react';
import { listEquipment, createEquipment, updateEquipment, deleteEquipment } from '../api/equipment.js';
import { useFetch } from '../hooks/useFetch.js';
import { useToast } from '../context/ToastContext.jsx';
import PageHeader from '../components/common/PageHeader.jsx';
import EquipmentForm from '../components/equipment/EquipmentForm.jsx';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import Spinner from '../components/common/Spinner.jsx';
import ErrorState from '../components/common/ErrorState.jsx';
import EmptyState from '../components/common/EmptyState.jsx';

export default function ManageEquipmentPage() {
  const { showToast } = useToast();
  const fetcher = useFetch(() => listEquipment({ includeInactive: 'true' }), []);
  const [formOpen, setFormOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const [target, setTarget] = useState(null);
  const [busy, setBusy] = useState(false);
  function submit(body) {
    setBusy(true);
    const action = selected ? updateEquipment(selected.id, body) : createEquipment(body);
    action.then(() => {
      showToast({ type: 'success', message: selected ? 'Equipment updated' : 'Equipment added' });
      setFormOpen(false);
      fetcher.refetch();
    }).catch((error) => showToast({ type: 'error', message: error.message })).finally(() => setBusy(false));
  }
  function toggleActive() {
    setBusy(true);
    const action = target.isActive ? deleteEquipment(target.id) : updateEquipment(target.id, { isActive: true });
    action.then(() => {
      showToast({ type: 'success', message: target.isActive ? 'Equipment deactivated' : 'Equipment reactivated' });
      setTarget(null);
      fetcher.refetch();
    }).catch((error) => showToast({ type: 'error', message: error.message })).finally(() => setBusy(false));
  }
  return (
    <div className="page">
      <PageHeader title="Manage equipment" actions={<button type="button" className="button" onClick={() => { setSelected(null); setFormOpen(true); }}>Add equipment</button>} />
      {fetcher.loading ? <Spinner /> : fetcher.error ? <ErrorState message={fetcher.error.message} retry={fetcher.refetch} /> : fetcher.data?.length ? (
        <div className="table-wrap"><table><thead><tr><th>Name</th><th>Description</th><th>Total quantity</th><th>Status</th><th>Actions</th></tr></thead><tbody>{fetcher.data.map((item) => (
          <tr key={item.id} className={!item.isActive ? 'inactive-row' : ''}>
            <td>{item.name}</td><td>{item.description || '—'}</td><td>{item.totalQuantity}</td><td>{item.isActive ? 'Active' : 'Inactive'}</td>
            <td><button type="button" className="button secondary" onClick={() => { setSelected(item); setFormOpen(true); }}>Edit</button><button type="button" className={`button ${item.isActive ? 'danger' : 'secondary'}`} onClick={() => setTarget(item)}>{item.isActive ? 'Deactivate' : 'Reactivate'}</button></td>
          </tr>
        ))}</tbody></table></div>
      ) : <EmptyState title="No equipment" />}
      <EquipmentForm open={formOpen} item={selected} busy={busy} onSubmit={submit} onClose={() => setFormOpen(false)} />
      <ConfirmDialog open={Boolean(target)} title={target?.isActive ? 'Deactivate equipment' : 'Reactivate equipment'} message={target ? `${target.isActive ? 'Deactivate' : 'Reactivate'} ${target.name}?` : ''} confirmLabel={target?.isActive ? 'Deactivate' : 'Reactivate'} danger={target?.isActive} busy={busy} onConfirm={toggleActive} onClose={() => setTarget(null)} />
    </div>
  );
}
