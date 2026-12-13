import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getDashboard } from '../api/dashboard.js';
import { useFetch } from '../hooks/useFetch.js';
import Spinner from '../components/common/Spinner.jsx';
import ErrorState from '../components/common/ErrorState.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';
import PageHeader from '../components/common/PageHeader.jsx';

export default function DashboardPage() {
  const { user } = useAuth();
  const { data, loading, error, refetch } = useFetch(getDashboard, []);
  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error.message} retry={refetch} />;
  if (!data) return null;
  if (data.role === 'member') {
    return (
      <div className="page">
        <PageHeader title={`Good to see you, ${user.name.split(' ')[0]}`} actions={<Link className="button" to="/book">New booking</Link>} />
        <div className="dashboard-tiles">
          {Object.entries(data.counts).map(([status, count]) => (
            <Link key={status} className="dashboard-tile" to={`/my-bookings?status=${status}`}>
              <StatusBadge status={status} /><strong>{count}</strong>
            </Link>
          ))}
        </div>
        <section>
          <h2>Your upcoming bookings</h2>
          {data.upcoming.length ? data.upcoming.map((booking) => (
            <div className="list-card" key={booking.id}><div><strong>{booking.title}</strong><p>{booking.venue?.name} · {booking.date} · {booking.startTime}–{booking.endTime}</p></div><StatusBadge status={booking.status} /></div>
          )) : <EmptyState title="No upcoming bookings" message="Request a venue and equipment for your next event." action={<Link className="button" to="/book">New booking</Link>} />}
        </section>
      </div>
    );
  }
  const maxHours = Math.max(1, ...data.venueUsage.map((item) => item.hours));
  return (
    <div className="page">
      <PageHeader title={`Good to see you, ${user.name.split(' ')[0]}`} />
      <div className="dashboard-tiles">
        <Link className={`dashboard-tile ${data.pendingCount ? 'highlight' : ''}`} to="/coordinator/queue?status=pending"><span>Pending requests</span><strong>{data.pendingCount}</strong></Link>
      </div>
      <section>
        <h2>Today's approved bookings</h2>
        {data.today.length ? data.today.map((booking) => <div className="list-card" key={booking.id}><div><strong>{booking.title}</strong><p>{booking.venue?.name} · {booking.startTime}–{booking.endTime}</p></div><StatusBadge status={booking.status} /></div>) : <EmptyState title="No bookings today" />}
      </section>
      <section>
        <h2>Venue usage — next 30 days</h2>
        {data.venueUsage.length ? data.venueUsage.map((item) => (
          <div className="usage-row" key={item.venueId}>
            <div><strong>{item.name}</strong><span>{item.hours} h · {item.bookings} bookings</span></div>
            <div className="usage-track"><span style={{ width: `${(item.hours / maxHours) * 100}%` }}></span></div>
          </div>
        )) : <EmptyState title="No venue usage" />}
      </section>
      <div className="quick-links"><Link className="button" to="/coordinator/queue">Booking queue</Link><Link className="button secondary" to="/coordinator/venues">Manage venues</Link><Link className="button secondary" to="/coordinator/equipment">Manage equipment</Link></div>
    </div>
  );
}
