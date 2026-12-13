import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import StatusBadge from '../components/common/StatusBadge.jsx';

describe('StatusBadge', () => {
  it.each(['pending', 'approved', 'rejected', 'cancelled'])('shows text for %s', (status) => {
    render(<StatusBadge status={status} />);
    expect(screen.getByText(status)).toBeInTheDocument();
  });
});
