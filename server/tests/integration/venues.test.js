import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { app } from '../../src/app.js';
import { User } from '../../src/models/User.js';
import { startTestDb, clearTestDb, stopTestDb } from '../setup/db.js';

beforeAll(async () => startTestDb());
afterAll(async () => stopTestDb());
beforeEach(async () => clearTestDb());

async function authFor(role = 'member') {
  const user = await User.create({
    name: role === 'coordinator' ? 'Campus Coordinator' : 'Test Member',
    email: `${role}-${Math.random()}@test.local`,
    passwordHash: await bcrypt.hash('Password123', 10),
    role
  });
  const login = await request(app).post('/api/auth/login').send({ email: user.email, password: 'Password123' });
  return login.body.data.token;
}

describe('venues API', () => {
  it('forbids members from creating venues', async () => {
    const token = await authFor('member');
    const response = await request(app).post('/api/venues').set('Authorization', `Bearer ${token}`).send({
      name: 'Test Venue',
      location: 'Test Building',
      capacity: 100
    });
    expect(response.status).toBe(403);
  });
  it('allows coordinators to create, update, and soft delete venues', async () => {
    const token = await authFor('coordinator');
    const created = await request(app).post('/api/venues').set('Authorization', `Bearer ${token}`).send({
      name: 'Test Hall',
      location: 'Block A',
      capacity: 200,
      openTime: '08:00',
      closeTime: '20:00'
    });
    expect(created.status).toBe(201);
    const id = created.body.data.id;
    const updated = await request(app).put(`/api/venues/${id}`).set('Authorization', `Bearer ${token}`).send({
      name: 'Test Hall',
      location: 'Block B',
      capacity: 210,
      openTime: '08:00',
      closeTime: '20:00',
      isActive: true
    });
    expect(updated.status).toBe(200);
    const deleted = await request(app).delete(`/api/venues/${id}`).set('Authorization', `Bearer ${token}`);
    expect(deleted.status).toBe(200);
    expect(deleted.body.data.isActive).toBe(false);
  });
  it('returns validation errors for invalid venue hours', async () => {
    const token = await authFor('coordinator');
    const response = await request(app).post('/api/venues').set('Authorization', `Bearer ${token}`).send({
      name: 'Bad Hall',
      location: 'Block A',
      capacity: 0,
      openTime: '20:00',
      closeTime: '08:00'
    });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });
});
