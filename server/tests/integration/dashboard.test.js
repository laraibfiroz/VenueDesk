import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { DateTime } from 'luxon';
import { app } from '../../src/app.js';
import { User } from '../../src/models/User.js';
import { Venue } from '../../src/models/Venue.js';
import { Booking } from '../../src/models/Booking.js';
import { startTestDb, clearTestDb, stopTestDb } from '../setup/db.js';

beforeAll(async () => startTestDb());
afterAll(async () => stopTestDb());
beforeEach(async () => clearTestDb());

async function createUser(role, email) {
  return User.create({ name: 'Test User', email, passwordHash: await bcrypt.hash('Password123', 10), role });
}

async function login(user) {
  const response = await request(app).post('/api/auth/login').send({ email: user.email, password: 'Password123' });
  return response.body.data.token;
}

describe('dashboard API', () => {
  it('returns member counts and venue usage for coordinator', async () => {
    const member = await createUser('member', 'member-dashboard@test.local');
    const coordinator = await createUser('coordinator', 'coordinator-dashboard@test.local');
    const venue = await Venue.create({ name: 'Dashboard Hall', location: 'Block H', capacity: 100, openTime: '08:00', closeTime: '20:00' });
    const startAt = DateTime.now().plus({ days: 2 }).set({ hour: 10, minute: 0, second: 0, millisecond: 0 }).toUTC().toJSDate();
    const endAt = DateTime.now().plus({ days: 2 }).set({ hour: 12, minute: 0, second: 0, millisecond: 0 }).toUTC().toJSDate();
    await Booking.create({ venue: venue._id, requestedBy: member._id, title: 'Approved Workshop', attendees: 50, startAt, endAt, status: 'approved' });
    await Booking.create({ venue: venue._id, requestedBy: member._id, title: 'Pending Workshop', attendees: 40, startAt, endAt, status: 'pending' });

    const memberToken = await login(member);
    const memberResponse = await request(app).get('/api/dashboard/summary').set('Authorization', `Bearer ${memberToken}`);
    expect(memberResponse.status).toBe(200);
    expect(memberResponse.body.data.role).toBe('member');
    expect(memberResponse.body.data.counts.approved).toBe(1);
    expect(memberResponse.body.data.counts.pending).toBe(1);

    const coordinatorToken = await login(coordinator);
    const coordinatorResponse = await request(app).get('/api/dashboard/summary').set('Authorization', `Bearer ${coordinatorToken}`);
    expect(coordinatorResponse.status).toBe(200);
    expect(coordinatorResponse.body.data.role).toBe('coordinator');
    expect(coordinatorResponse.body.data.pendingCount).toBe(1);
  });
});
