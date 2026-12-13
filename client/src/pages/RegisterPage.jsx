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
  function update(field, value) {
    setValues((old) => ({ ...old, [field]: value }));
    setErrors((old) => ({ ...old, [field]: undefined }));
    setServerError('');
  }
  async function submit(event) {
    event.preventDefault();
    const next = {};
    if (values.name.trim().length < 2) next.name = 'Name must be at least 2 characters.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) next.email = 'Enter a valid email.';
    if (values.password.length < 8 || !/[A-Za-z]/.test(values.password) || !/\d/.test(values.password)) next.password = 'Use 8–72 characters with a letter and digit.';
    if (values.confirmPassword !== values.password) next.confirmPassword = 'Passwords do not match.';
    setErrors(next);
    if (Object.keys(next).length) {
      document.getElementById(`register-${Object.keys(next)[0]}`)?.focus();
      return;
    }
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
          <FormField id="register-name" label="Name" error={errors.name}><input autoComplete="name" required value={values.name} onChange={(event) => update('name', event.target.value)} /></FormField>
          <FormField id="register-email" label="Email" error={errors.email}><input type="email" autoComplete="email" required value={values.email} onChange={(event) => update('email', event.target.value)} /></FormField>
          <FormField id="register-password" label="Password" error={errors.password}><input type="password" autoComplete="new-password" required value={values.password} onChange={(event) => update('password', event.target.value)} /></FormField>
          <FormField id="register-confirmPassword" label="Confirm password" error={errors.confirmPassword}><input type="password" autoComplete="new-password" required value={values.confirmPassword} onChange={(event) => update('confirmPassword', event.target.value)} /></FormField>
          <button type="submit" className="button" disabled={busy}>{busy ? 'Creating…' : 'Register'}</button>
        </form>
        <p>Already registered? <Link to="/login">Log in</Link></p>
      </div>
    </main>
  );
}
