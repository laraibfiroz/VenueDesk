import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { DateTime } from 'luxon';
import { app } from '../../src/app.js';
import { User } from '../../src/models/User.js';
import { Venue } from '../../src/models/Venue.js';
import { Equipment } from '../../src/models/Equipment.js';
import { Booking } from '../../src/models/Booking.js';
import { startTestDb, clearTestDb, stopTestDb } from '../setup/db.js';
import { config } from '../../src/config/env.js';

beforeAll(async () => startTestDb());
afterAll(async () => stopTestDb());
beforeEach(async () => clearTestDb());

async function createUser(role, email) {
  return User.create({
    name: role === 'coordinator' ? 'Campus Coordinator' : 'Test Member',
    email,
    passwordHash: await bcrypt.hash('Password123', 10),
    role
  });
}

async function login(user) {
  const response = await request(app).post('/api/auth/login').send({ email: user.email, password: 'Password123' });
  return response.body.data.token;
}

function futureDateAndTimes(start = '10:00', end = '12:00', offset = 3) {
  const date = DateTime.now().setZone(config.APP_TIMEZONE).plus({ days: offset }).toFormat('yyyy-MM-dd');
  return { date, startTime: start, endTime: end };
}

describe('booking API', () => {
  it('creates a pending booking with UTC instants', async () => {
    const member = await createUser('member', 'member@booking.test');
    const venue = await Venue.create({ name: 'Seminar Hall', location: 'Block A', capacity: 100, openTime: '08:00', closeTime: '20:00' });
    const token = await login(member);
    const times = futureDateAndTimes();
    const response = await request(app).post('/api/bookings').set('Authorization', `Bearer ${token}`).send({
      venueId: venue.id,
      title: 'Test Workshop',
      attendees: 40,
      date: times.date,
      startTime: times.startTime,
      endTime: times.endTime,
      equipment: []
    });
    expect(response.status).toBe(201);
    expect(response.body.data.status).toBe('pending');
    expect(response.body.data.startAt).toMatch(/Z$/);
  });

  it('returns overlap conflicts for approved venue bookings', async () => {
    const member = await createUser('member', 'member2@booking.test');
    const venue = await Venue.create({ name: 'Conflict Hall', location: 'Block B', capacity: 100, openTime: '08:00', closeTime: '20:00' });
    const times = futureDateAndTimes();
    const startAt = DateTime.fromISO(`${times.date}T10:00`, { zone: config.APP_TIMEZONE }).toUTC().toJSDate();
    const endAt = DateTime.fromISO(`${times.date}T12:00`, { zone: config.APP_TIMEZONE }).toUTC().toJSDate();
    await Booking.create({ venue: venue._id, requestedBy: member._id, title: 'Approved Event', attendees: 50, startAt, endAt, status: 'approved' });
    const token = await login(member);
    const response = await request(app).post('/api/bookings').set('Authorization', `Bearer ${token}`).send({
      venueId: venue.id,
      title: 'Overlapping Event',
      attendees: 20,
      date: times.date,
      startTime: '11:00',
      endTime: '13:00',
      equipment: []
    });
    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('BOOKING_OVERLAP');
    expect(response.body.error.details.conflicts.length).toBeGreaterThan(0);
  });

  it('allows touching ranges and pending-only overlap', async () => {
    const member = await createUser('member', 'member3@booking.test');
    const venue = await Venue.create({ name: 'Touch Hall', location: 'Block C', capacity: 100, openTime: '08:00', closeTime: '20:00' });
    const times = futureDateAndTimes();
    const startAt = DateTime.fromISO(`${times.date}T10:00`, { zone: config.APP_TIMEZONE }).toUTC().toJSDate();
    const endAt = DateTime.fromISO(`${times.date}T12:00`, { zone: config.APP_TIMEZONE }).toUTC().toJSDate();
    await Booking.create({ venue: venue._id, requestedBy: member._id, title: 'Existing Pending', attendees: 20, startAt, endAt, status: 'pending' });
    const token = await login(member);
    const touching = await request(app).post('/api/bookings').set('Authorization', `Bearer ${token}`).send({
      venueId: venue.id, title: 'Touching Event', attendees: 20, date: times.date,
      startTime: '12:00', endTime: '13:00', equipment: []
    });
    expect(touching.status).toBe(201);
  });

  it('checks equipment peak usage', async () => {
    const member = await createUser('member', 'member4@booking.test');
    const venue = await Venue.create({ name: 'Equipment Hall', location: 'Block D', capacity: 100, openTime: '08:00', closeTime: '20:00' });
    const otherVenue = await Venue.create({ name: 'Other Hall', location: 'Block F', capacity: 100, openTime: '08:00', closeTime: '20:00' });
    const equipment = await Equipment.create({ name: 'Projector', totalQuantity: 1 });
    const times = futureDateAndTimes();
    const startAt = DateTime.fromISO(`${times.date}T10:00`, { zone: config.APP_TIMEZONE }).toUTC().toJSDate();
    const endAt = DateTime.fromISO(`${times.date}T12:00`, { zone: config.APP_TIMEZONE }).toUTC().toJSDate();
    await Booking.create({
      venue: otherVenue._id, requestedBy: member._id, title: 'Approved Use', attendees: 20,
      startAt, endAt, status: 'approved', equipment: [{ item: equipment._id, quantity: 1 }]
    });
    const token = await login(member);
    const response = await request(app).post('/api/bookings').set('Authorization', `Bearer ${token}`).send({
      venueId: venue.id, title: 'Equipment Request', attendees: 20, date: times.date,
      startTime: '11:00', endTime: '13:00', equipment: [{ equipmentId: equipment.id, quantity: 1 }]
    });
    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('EQUIPMENT_UNAVAILABLE');
  });

  it('allows a coordinator to approve a pending booking', async () => {
    const member = await createUser('member', 'member5@booking.test');
    const coordinator = await createUser('coordinator', 'coordinator5@booking.test');
    const venue = await Venue.create({ name: 'Approval Hall', location: 'Block E', capacity: 100, openTime: '08:00', closeTime: '20:00' });
    const times = futureDateAndTimes();
    const booking = await Booking.create({
      venue: venue._id, requestedBy: member._id, title: 'Approval Test', attendees: 20,
      startAt: DateTime.fromISO(`${times.date}T10:00`, { zone: config.APP_TIMEZONE }).toUTC().toJSDate(),
      endAt: DateTime.fromISO(`${times.date}T12:00`, { zone: config.APP_TIMEZONE }).toUTC().toJSDate(),
      status: 'pending'
    });
    const token = await login(coordinator);
    const response = await request(app).patch(`/api/bookings/${booking.id}/approve`).set('Authorization', `Bearer ${token}`).send({ note: 'Approved for the club.' });
    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe('approved');
  });
});
