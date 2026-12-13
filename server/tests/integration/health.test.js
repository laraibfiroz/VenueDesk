import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../../src/app.js';
import { startTestDb, stopTestDb } from '../setup/db.js';

beforeAll(async () => startTestDb());
afterAll(async () => stopTestDb());

describe('health and config', () => {
  it('reports database connected', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body.data.database).toBe('connected');
  });
  it('returns public app config', async () => {
    const response = await request(app).get('/api/config');
    expect(response.status).toBe(200);
    expect(response.body.data.slotMinutes).toBe(30);
  });
});
