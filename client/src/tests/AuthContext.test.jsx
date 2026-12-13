import React from 'react';
import { randomUUID } from 'node:crypto';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({
  login: vi.fn(),
  register: vi.fn(),
  me: vi.fn()
}));

vi.mock('../api/auth.js', () => api);

import { AuthProvider, useAuth } from '../context/AuthContext.jsx';

function AuthActions() {
  const { user, login, register } = useAuth();
  const credentials = { email: 'member@example.test', password: randomUUID() };
  return (
    <>
      <button onClick={() => login(credentials)}>Log in</button>
      <button onClick={() => register({ ...credentials, name: 'Test Member' })}>Register</button>
      <output>{user?.email ?? 'Signed out'}</output>
    </>
  );
}

function renderAuth() {
  return render(
    <MemoryRouter>
      <AuthProvider><AuthActions /></AuthProvider>
    </MemoryRouter>
  );
}

describe('AuthProvider', () => {
  beforeEach(() => {
    localStorage.clear();
    api.login.mockReset();
    api.register.mockReset();
    api.me.mockReset();
  });

  afterEach(() => cleanup());

  it('uses the login API and stores the returned session', async () => {
    const user = { id: 'member-id', email: 'member@example.test', role: 'member' };
    const token = randomUUID();
    api.login.mockResolvedValue({ user, token });
    api.me.mockResolvedValue(user);
    renderAuth();

    fireEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByText(user.email)).toBeInTheDocument();
    expect(api.login).toHaveBeenCalledWith({ email: user.email, password: expect.any(String) });
    expect(localStorage.getItem('venuedesk_token')).toBe(token);
  });

  it('uses the registration API and stores the returned session', async () => {
    const user = { id: 'new-member-id', email: 'member@example.test', role: 'member' };
    const token = randomUUID();
    api.register.mockResolvedValue({ user, token });
    api.me.mockResolvedValue(user);
    renderAuth();

    fireEvent.click(screen.getByRole('button', { name: 'Register' }));

    expect(await screen.findByText(user.email)).toBeInTheDocument();
    expect(api.register).toHaveBeenCalledWith({
      email: user.email,
      password: expect.any(String),
      name: 'Test Member'
    });
    expect(localStorage.getItem('venuedesk_token')).toBe(token);
  });
});
