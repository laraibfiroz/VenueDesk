import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import FormField from '../components/common/FormField.jsx';
import Alert from '../components/common/Alert.jsx';

export default function LoginPage() {
  const { user, login, loading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);
  if (!loading && user) return <Navigate to="/" replace />;
  function fill(email, password) { setValues({ email, password }); }
  async function submit(event) {
    event.preventDefault();
    const next = {};
    if (!values.email) next.email = 'Email is required.';
    if (!values.password) next.password = 'Password is required.';
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    setServerError('');
    try {
      await login(values);
      navigate(location.state?.from?.pathname || '/', { replace: true });
    } catch (error) {
      setServerError(error.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="auth-page">
      <div className="auth-card card">
        <h1>Log in to VenueDesk</h1>
        {serverError && <Alert>{serverError}</Alert>}
        <form onSubmit={submit} noValidate>
          <FormField id="login-email" label="Email" error={errors.email}><input type="email" value={values.email} onChange={(event) => setValues({ ...values, email: event.target.value })} /></FormField>
          <FormField id="login-password" label="Password" error={errors.password}><input type="password" value={values.password} onChange={(event) => setValues({ ...values, password: event.target.value })} /></FormField>
          <button type="submit" className="button" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
        </form>
        <p>New to VenueDesk? <Link to="/register">Create an account</Link></p>
        {import.meta.env.DEV && (
          <div className="demo-box">
            <strong>Demo accounts</strong>
            <button type="button" className="button secondary" onClick={() => fill('coordinator@venuedesk.test', 'Coordinator123')}>Fill coordinator</button>
            <button type="button" className="button secondary" onClick={() => fill('member@venuedesk.test', 'Member12345')}>Fill member</button>
          </div>
        )}
      </div>
    </main>
  );
}
