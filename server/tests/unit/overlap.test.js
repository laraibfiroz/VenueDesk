import { describe, it, expect } from 'vitest';
import { overlaps, peakUsage } from '../../src/utils/overlap.js';

describe('overlaps', () => {
  it.each([
    ['12:00–14:00', '2026-12-14T10:00:00Z', '2026-12-14T12:00:00Z', '2026-12-14T12:00:00Z', '2026-12-14T14:00:00Z', false],
    ['09:00–10:00', '2026-12-14T10:00:00Z', '2026-12-14T12:00:00Z', '2026-12-14T09:00:00Z', '2026-12-14T10:00:00Z', false],
    ['11:00–13:00', '2026-12-14T10:00:00Z', '2026-12-14T12:00:00Z', '2026-12-14T11:00:00Z', '2026-12-14T13:00:00Z', true],
    ['09:30–10:30', '2026-12-14T10:00:00Z', '2026-12-14T12:00:00Z', '2026-12-14T09:30:00Z', '2026-12-14T10:30:00Z', true],
    ['10:30–11:30', '2026-12-14T10:00:00Z', '2026-12-14T12:00:00Z', '2026-12-14T10:30:00Z', '2026-12-14T11:30:00Z', true],
    ['08:00–14:00', '2026-12-14T10:00:00Z', '2026-12-14T12:00:00Z', '2026-12-14T08:00:00Z', '2026-12-14T14:00:00Z', true],
    ['identical', '2026-12-14T10:00:00Z', '2026-12-14T12:00:00Z', '2026-12-14T10:00:00Z', '2026-12-14T12:00:00Z', true]
  ])('%s', (_name, aStart, aEnd, bStart, bEnd, expected) => {
    expect(overlaps(aStart, aEnd, bStart, bEnd)).toBe(expected);
  });
});

describe('peakUsage', () => {
  it('returns peak 3 for overlapping window', () => {
    const bookings = [
      { startAt: '2026-12-14T10:00:00Z', endAt: '2026-12-14T11:00:00Z', quantity: 2 },
      { startAt: '2026-12-14T13:00:00Z', endAt: '2026-12-14T14:00:00Z', quantity: 2 },
      { startAt: '2026-12-14T10:30:00Z', endAt: '2026-12-14T12:00:00Z', quantity: 1 }
    ];
    expect(peakUsage(bookings, '2026-12-14T10:00:00Z', '2026-12-14T14:00:00Z')).toBe(3);
  });
  it('returns peak 1 outside the overlap cluster', () => {
    const bookings = [
      { startAt: '2026-12-14T10:00:00Z', endAt: '2026-12-14T11:00:00Z', quantity: 2 },
      { startAt: '2026-12-14T13:00:00Z', endAt: '2026-12-14T14:00:00Z', quantity: 2 },
      { startAt: '2026-12-14T10:30:00Z', endAt: '2026-12-14T12:00:00Z', quantity: 1 }
    ];
    expect(peakUsage(bookings, '2026-12-14T11:00:00Z', '2026-12-14T13:00:00Z')).toBe(1);
  });
  it('uses peak rather than naive sum', () => {
    const bookings = [
      { startAt: '2026-12-14T10:00:00Z', endAt: '2026-12-14T11:00:00Z', quantity: 2 },
      { startAt: '2026-12-14T13:00:00Z', endAt: '2026-12-14T14:00:00Z', quantity: 2 }
    ];
    expect(peakUsage(bookings, '2026-12-14T10:00:00Z', '2026-12-14T14:00:00Z')).toBe(2);
  });
  it('handles back-to-back ranges', () => {
    const bookings = [
      { startAt: '2026-12-14T10:00:00Z', endAt: '2026-12-14T11:00:00Z', quantity: 2 },
      { startAt: '2026-12-14T11:00:00Z', endAt: '2026-12-14T12:00:00Z', quantity: 2 }
    ];
    expect(peakUsage(bookings, '2026-12-14T10:00:00Z', '2026-12-14T12:00:00Z')).toBe(2);
  });
  it('returns zero for no bookings', () => {
    expect(peakUsage([], '2026-12-14T10:00:00Z', '2026-12-14T12:00:00Z')).toBe(0);
  });
});
