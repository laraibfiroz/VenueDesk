import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, vi, expect, beforeEach } from 'vitest';

const { createBookingMock } = vi.hoisted(() => ({ createBookingMock: vi.fn() }));
vi.mock('../api/bookings.js', () => ({ createBooking: createBookingMock }));
vi.mock('../api/venues.js', () => ({
  listVenues: vi.fn().mockResolvedValue([{ id: 'venue1', name: 'Seminar Hall', capacity: 200, openTime: '08:00', closeTime: '20:00' }]),
  getVenueAvailability: vi.fn().mockResolvedValue({ approved: [] })
}));
vi.mock('../api/equipment.js', () => ({
  listEquipment: vi.fn().mockResolvedValue([]),
  getEquipmentAvailability: vi.fn().mockResolvedValue([])
}));
vi.mock('../context/ConfigContext.jsx', () => ({
  useConfig: () => ({ maxAdvanceDays: 60, minLeadMinutes: 30 })
}));
vi.mock('../context/ToastContext.jsx', () => ({
  useToast: () => ({ showToast: vi.fn() })
}));

import BookingForm from '../components/bookings/BookingForm.jsx';

describe('BookingForm', () => {
  beforeEach(() => createBookingMock.mockReset());
  it('shows validation and does not call API for invalid fields', async () => {
    render(<MemoryRouter><BookingForm initial={{ venueId: 'venue1', date: '2026-12-20', startTime: '12:00', endTime: '11:00' }} /></MemoryRouter>);
    fireEvent.change(await screen.findByLabelText('Title'), { target: { value: 'AB' } });
    fireEvent.change(screen.getByLabelText('Attendees'), { target: { value: '201' } });
    fireEvent.click(screen.getByRole('button', { name: 'Request booking' }));
    expect(screen.getByText('End time must be after start time.')).toBeInTheDocument();
    expect(screen.getByText(/Attendees cannot exceed capacity/)).toBeInTheDocument();
    expect(createBookingMock).not.toHaveBeenCalled();
  });
});
