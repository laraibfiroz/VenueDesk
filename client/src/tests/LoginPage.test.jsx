import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { cleanup } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { describe, it, vi, expect, afterEach } from 'vitest';

const { loginMock } = vi.hoisted(() => ({ loginMock: vi.fn() }));
vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => ({ user: null, loading: false, login: loginMock })
}));

import LoginPage from '../pages/LoginPage.jsx';

describe('LoginPage', () => {
  afterEach(() => cleanup());
  it('shows a server 401 error', async () => {
    loginMock.mockReset();
    loginMock.mockRejectedValue({ status: 401, message: 'Invalid email or password' });
    render(<MemoryRouter><Routes><Route path="*" element={<LoginPage />} /></Routes></MemoryRouter>);
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'member@test.local' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'Password123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByText('Invalid email or password')).toBeInTheDocument();
  });
  it('disables the submit button while logging in', async () => {
    loginMock.mockReset();
    loginMock.mockReturnValue(new Promise(() => {}));
    render(<MemoryRouter><Routes><Route path="*" element={<LoginPage />} /></Routes></MemoryRouter>);
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'member@test.local' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'Password123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Logging in…' })).toBeDisabled());
  });
});
