import { describe, it, expect } from 'vitest';
import { registerSchema } from '../../src/validators/auth.schema.js';
import { createBookingSchema, rejectSchema } from '../../src/validators/booking.schema.js';

describe('server validators', () => {
  it('requires letter and digit in password', () => {
    expect(registerSchema.safeParse({ name: 'Test User', email: 'test@example.com', password: 'Password123' }).success).toBe(true);
    expect(registerSchema.safeParse({ name: 'Test User', email: 'test@example.com', password: 'abcdefgh' }).success).toBe(false);
  });
  it('rejects duplicate equipment lines', () => {
    const parsed = createBookingSchema.safeParse({
      venueId: '507f1f77bcf86cd799439011',
      title: 'Test booking',
      attendees: 10,
      date: '2026-12-14',
      startTime: '10:00',
      endTime: '11:00',
      equipment: [
        { equipmentId: '507f1f77bcf86cd799439012', quantity: 1 },
        { equipmentId: '507f1f77bcf86cd799439012', quantity: 1 }
      ]
    });
    expect(parsed.success).toBe(false);
  });
  it('requires reject notes', () => {
    expect(rejectSchema.safeParse({ note: 'ab' }).success).toBe(false);
    expect(rejectSchema.safeParse({ note: 'Reserved for maintenance.' }).success).toBe(true);
  });
});
