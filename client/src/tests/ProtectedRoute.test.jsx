import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { describe, it, vi, expect } from 'vitest';

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => ({ user: null, loading: false })
}));

import ProtectedRoute from '../components/common/ProtectedRoute.jsx';

describe('ProtectedRoute', () => {
  it('redirects anonymous users to login', () => {
    render(
      <MemoryRouter initialEntries={['/venues']}>
        <Routes>
          <Route path="/login" element={<div>Login page</div>} />
          <Route path="/venues" element={<ProtectedRoute><div>Venues</div></ProtectedRoute>} />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText('Login page')).toBeInTheDocument();
  });
});
