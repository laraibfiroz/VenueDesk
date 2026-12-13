import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import DayTimeline from '../components/venues/DayTimeline.jsx';

describe('DayTimeline', () => {
  it('renders approved and pending bars and calls free slot callback', () => {
    const onSelectFreeSlot = vi.fn();
    render(
      <DayTimeline
        openTime="08:00"
        closeTime="12:00"
        approved={[{ id: '1', title: 'Workshop', startTime: '08:00', endTime: '10:00' }]}
        myPending={[{ id: '2', title: 'Club practice', startTime: '10:00', endTime: '10:30' }]}
        onSelectFreeSlot={onSelectFreeSlot}
      />
    );
    expect(screen.getByLabelText(/Approved Workshop/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Pending Club practice/)).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Select free slot 10:00 to 12:00'));
    expect(onSelectFreeSlot).toHaveBeenCalledWith({ startTime: '10:00', endTime: '12:00' });
  });
});
