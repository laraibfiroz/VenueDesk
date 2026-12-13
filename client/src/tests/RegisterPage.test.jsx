import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, vi, expect } from 'vitest';

const { registerMock } = vi.hoisted(() => ({ registerMock: vi.fn() }));
vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => ({ user: null, register: registerMock })
}));

import RegisterPage from '../pages/RegisterPage.jsx';

describe('RegisterPage', () => {
  it('focuses and clears the first invalid field as the user corrects it', () => {
    render(<MemoryRouter><RegisterPage /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: 'Register' }));

    const name = screen.getByLabelText('Name');
    expect(name).toHaveFocus();
    expect(screen.getByText('Name must be at least 2 characters.')).toBeInTheDocument();

    fireEvent.change(name, { target: { value: 'Ada Lovelace' } });
    expect(screen.queryByText('Name must be at least 2 characters.')).not.toBeInTheDocument();
    expect(registerMock).not.toHaveBeenCalled();
  });
});
