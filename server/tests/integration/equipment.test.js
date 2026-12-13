import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { app } from '../../src/app.js';
import { User } from '../../src/models/User.js';
import { startTestDb, clearTestDb, stopTestDb } from '../setup/db.js';

beforeAll(async () => startTestDb());
afterAll(async () => stopTestDb());
beforeEach(async () => clearTestDb());

async function authFor(role) {
  const user = await User.create({
    name: role === 'coordinator' ? 'Campus Coordinator' : 'Test Member',
    email: `${role}-${Math.random()}@test.local`,
    passwordHash: await bcrypt.hash('Password123', 10),
    role
  });
  const login = await request(app).post('/api/auth/login').send({ email: user.email, password: 'Password123' });
  return login.body.data.token;
}

describe('equipment API', () => {
  it.each([
    ['invalid calendar date', 'date=2026-02-31&startTime=10:00&endTime=11:00'],
    ['time outside the 30-minute grid', 'date=2026-02-28&startTime=10:15&endTime=11:00']
  ])('rejects equipment availability with %s', async (_label, query) => {
    const token = await authFor('member');
    const response = await request(app)
      .get(`/api/equipment/availability?${query}`)
      .set('Authorization', `Bearer ${token}`);
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('creates and lists equipment for coordinators', async () => {
    const token = await authFor('coordinator');
    const created = await request(app).post('/api/equipment').set('Authorization', `Bearer ${token}`).send({
      name: 'Projector',
      description: 'Portable projector',
      totalQuantity: 4
    });
    expect(created.status).toBe(201);
    const list = await request(app).get('/api/equipment').set('Authorization', `Bearer ${token}`);
    expect(list.status).toBe(200);
    expect(list.body.data[0].name).toBe('Projector');
  });
  it('soft deletes equipment', async () => {
    const token = await authFor('coordinator');
    const created = await request(app).post('/api/equipment').set('Authorization', `Bearer ${token}`).send({
      name: 'Speaker',
      totalQuantity: 2
    });
    const deleted = await request(app).delete(`/api/equipment/${created.body.data.id}`).set('Authorization', `Bearer ${token}`);
    expect(deleted.status).toBe(200);
    expect(deleted.body.data.isActive).toBe(false);
  });
});
