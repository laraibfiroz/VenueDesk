import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { app } from '../../src/app.js';
import { startTestDb, clearTestDb, stopTestDb } from '../setup/db.js';

beforeAll(async () => startTestDb());
afterAll(async () => stopTestDb());
beforeEach(async () => clearTestDb());

describe('auth API', () => {
  it('registers a member and hides the password', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Test Member',
      email: 'member@example.test',
      password: 'Password123'
    });
    expect(response.status).toBe(201);
    expect(response.body.data.user.role).toBe('member');
    expect(response.body.data.user.passwordHash).toBeUndefined();
    expect(response.body.data.token).toBeTruthy();
  });

  it('rejects duplicate email and weak password', async () => {
    await request(app).post('/api/auth/register').send({ name: 'Test Member', email: 'same@example.test', password: 'Password123' });
    const duplicate = await request(app).post('/api/auth/register').send({ name: 'Other', email: 'same@example.test', password: 'Password123' });
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe('DUPLICATE_VALUE');
    const weak = await request(app).post('/api/auth/register').send({ name: 'Test Member', email: 'weak@example.test', password: 'abcdefgh' });
    expect(weak.status).toBe(400);
  });

  it('logs in and returns /me', async () => {
    await request(app).post('/api/auth/register').send({ name: 'Test Member', email: 'login@example.test', password: 'Password123' });
    const login = await request(app).post('/api/auth/login').send({ email: 'login@example.test', password: 'Password123' });
    expect(login.status).toBe(200);
    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${login.body.data.token}`);
    expect(me.status).toBe(200);
    expect(me.body.data.user.email).toBe('login@example.test');
  });

  it('uses a generic message for wrong login credentials', async () => {
    const response = await request(app).post('/api/auth/login').send({ email: 'missing@example.test', password: 'Password123' });
    expect(response.status).toBe(401);
    expect(response.body.error.message).toBe('Invalid email or password');
  });

  it('requires a token for /me', async () => {
    const response = await request(app).get('/api/auth/me');
    expect(response.status).toBe(401);
  });
});
