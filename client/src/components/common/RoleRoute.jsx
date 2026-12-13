import React from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { Link } from 'react-router-dom';

export default function RoleRoute({ role, children }) {
  const { user } = useAuth();
  if (!user) return null;
  if (user.role !== role) {
    return (
      <div className="page">
        <h1>No access</h1>
        <p>You do not have permission to view this page.</p>
        <Link className="button" to="/">Go to dashboard</Link>
      </div>
    );
  }
  return children;
}
