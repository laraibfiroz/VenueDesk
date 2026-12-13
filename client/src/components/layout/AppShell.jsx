import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { CalendarDays, LayoutDashboard, LogOut, Menu, Package, Users, Building2, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { getDashboard } from '../../api/dashboard.js';

export default function AppShell() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(0);
  const drawerRef = useRef(null);
  const location = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (user?.role !== 'coordinator') return;
    const refresh = () => getDashboard().then((data) => setPending(data.pendingCount)).catch(() => {});
    refresh();
    window.addEventListener('venuedesk:refreshPending', refresh);
    return () => window.removeEventListener('venuedesk:refreshPending', refresh);
  }, [location.pathname, user]);

  useEffect(() => {
    if (!open) return;
    const drawer = drawerRef.current;
    const focusable = drawer?.querySelectorAll('a, button');
    focusable?.[0]?.focus();
    function onKeyDown(event) {
      if (event.key === 'Escape') setOpen(false);
      if (event.key !== 'Tab' || !drawer) return;
      const items = drawer.querySelectorAll('a, button');
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const title = location.pathname === '/' ? 'Dashboard'
    : location.pathname.startsWith('/venues') ? 'Venues'
    : location.pathname === '/book' ? 'New booking'
    : location.pathname.startsWith('/my-bookings') ? 'My bookings'
    : location.pathname.startsWith('/coordinator/queue') ? 'Booking queue'
    : location.pathname.startsWith('/coordinator/venues') ? 'Manage venues'
    : location.pathname.startsWith('/coordinator/equipment') ? 'Manage equipment'
    : 'VenueDesk';

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <aside ref={drawerRef} className={`sidebar ${open ? 'open' : ''}`} aria-label="Primary navigation">
        <div className="brand-row">
          <Link className="brand" to="/">VenueDesk</Link>
          <button type="button" className="icon-button drawer-close" aria-label="Close menu" onClick={() => setOpen(false)}><X size={20} /></button>
        </div>
        <nav>
          <NavLink to="/" end><LayoutDashboard size={18} /> Dashboard</NavLink>
          <NavLink to="/venues"><Building2 size={18} /> Venues</NavLink>
          <NavLink to="/book"><CalendarDays size={18} /> New booking</NavLink>
          <NavLink to="/my-bookings"><CalendarDays size={18} /> My bookings</NavLink>
          {user?.role === 'coordinator' && (
            <div className="nav-group">
              <div className="nav-label">Coordinator</div>
              <NavLink to="/coordinator/queue"><Users size={18} /> Booking queue {pending > 0 && <span className="nav-badge">{pending}</span>}</NavLink>
              <NavLink to="/coordinator/venues"><Building2 size={18} /> Manage venues</NavLink>
              <NavLink to="/coordinator/equipment"><Package size={18} /> Manage equipment</NavLink>
            </div>
          )}
        </nav>
        <div className="sidebar-user">
          <strong>{user?.name}</strong>
          <span>{user?.role}</span>
          <button type="button" className="button secondary" onClick={logout}><LogOut size={16} /> Log out</button>
        </div>
      </aside>
      {open && <button type="button" className="drawer-backdrop" aria-label="Close menu" onClick={() => setOpen(false)}></button>}
      <div className="main-column">
        <header className="topbar">
          <button type="button" className="icon-button menu-button" aria-label="Open menu" onClick={() => setOpen(true)}><Menu size={22} /></button>
          <h1>{title}</h1>
        </header>
        <main id="main-content" className="main-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
