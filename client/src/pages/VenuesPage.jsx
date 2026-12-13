import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { listVenues } from '../api/venues.js';
import { useFetch } from '../hooks/useFetch.js';
import { useDebounce } from '../hooks/useDebounce.js';
import { useAuth } from '../context/AuthContext.jsx';
import PageHeader from '../components/common/PageHeader.jsx';
import VenueCard from '../components/venues/VenueCard.jsx';
import Spinner from '../components/common/Spinner.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import ErrorState from '../components/common/ErrorState.jsx';

export default function VenuesPage() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get('search') || '');
  const [capacity, setCapacity] = useState(params.get('minCapacity') || '');
  const [includeInactive, setIncludeInactive] = useState(params.get('includeInactive') === 'true');
  const debounced = useDebounce(search, 300);
  const query = { search: debounced, minCapacity: capacity ? Number(capacity) : undefined, includeInactive: includeInactive ? 'true' : undefined };
  const { data, loading, error, refetch } = useFetch(() => listVenues(query), [debounced, capacity, includeInactive]);
  function updateSearch(event) {
    setSearch(event.target.value);
  }
  return (
    <div className="page">
      <PageHeader title="Venues" />
      <div className="filter-grid venue-filter">
        <label>Search<input value={search} onChange={updateSearch} placeholder="Name or location" /></label>
        <label>Minimum capacity<input type="number" min="0" value={capacity} onChange={(event) => setCapacity(event.target.value)} /></label>
        {user.role === 'coordinator' && <label className="check-label"><input type="checkbox" checked={includeInactive} onChange={(event) => setIncludeInactive(event.target.checked)} /> Show inactive</label>}
      </div>
      {loading ? <Spinner /> : error ? <ErrorState message={error.message} retry={refetch} /> : data?.length ? <div className="venue-grid">{data.map((venue) => <VenueCard key={venue.id} venue={venue} />)}</div> : <EmptyState title="No venues match your search" />}
    </div>
  );
}
