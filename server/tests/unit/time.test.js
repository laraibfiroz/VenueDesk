import { describe, it, expect } from 'vitest';
import { localToUtc, isThirtyMinuteGrid } from '../../src/utils/time.js';

describe('time utilities', () => {
  it('converts Kolkata local time to UTC', () => {
    expect(localToUtc('2026-12-14', '10:00').toISOString()).toBe('2026-12-14T04:30:00.000Z');
  });
  it('handles an America/New_York DST zone', () => {
    expect(localToUtc('2026-12-14', '10:00', 'America/New_York').toISOString()).toBe('2026-12-14T15:00:00.000Z');
  });
  it('checks 30-minute grid', () => {
    expect(isThirtyMinuteGrid('10:00')).toBe(true);
    expect(isThirtyMinuteGrid('10:30')).toBe(true);
    expect(isThirtyMinuteGrid('10:15')).toBe(false);
  });
  it('rejects end not after start', () => {
    const start = localToUtc('2026-12-14', '10:00');
    const end = localToUtc('2026-12-14', '09:30');
    expect(end <= start).toBe(true);
  });
});
