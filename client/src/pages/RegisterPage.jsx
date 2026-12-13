import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import FormField from '../components/common/FormField.jsx';
import Alert from '../components/common/Alert.jsx';

export default function RegisterPage() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/" replace />;
  async function submit(event) {
    event.preventDefault();
    const next = {};
    if (values.name.trim().length < 2) next.name = 'Name must be at least 2 characters.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) next.email = 'Enter a valid email.';
    if (values.password.length < 8 || !/[A-Za-z]/.test(values.password) || !/\d/.test(values.password)) next.password = 'Use 8–72 characters with a letter and digit.';
    if (values.confirmPassword !== values.password) next.confirmPassword = 'Passwords do not match.';
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    setServerError('');
    try {
      await register({ name: values.name, email: values.email, password: values.password });
      navigate('/');
    } catch (error) {
      setServerError(error.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="auth-page">
      <div className="auth-card card">
        <h1>Create an account</h1>
        {serverError && <Alert>{serverError}</Alert>}
        <form onSubmit={submit} noValidate>
          <FormField id="register-name" label="Name" error={errors.name}><input value={values.name} onChange={(event) => setValues({ ...values, name: event.target.value })} /></FormField>
          <FormField id="register-email" label="Email" error={errors.email}><input type="email" value={values.email} onChange={(event) => setValues({ ...values, email: event.target.value })} /></FormField>
          <FormField id="register-password" label="Password" error={errors.password}><input type="password" value={values.password} onChange={(event) => setValues({ ...values, password: event.target.value })} /></FormField>
          <FormField id="register-confirmPassword" label="Confirm password" error={errors.confirmPassword}><input type="password" value={values.confirmPassword} onChange={(event) => setValues({ ...values, confirmPassword: event.target.value })} /></FormField>
          <button type="submit" className="button" disabled={busy}>{busy ? 'Creating…' : 'Register'}</button>
        </form>
        <p>Already registered? <Link to="/login">Log in</Link></p>
      </div>
    </main>
  );
}
