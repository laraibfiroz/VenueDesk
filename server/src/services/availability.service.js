import { Booking } from '../models/Booking.js';
import { Equipment } from '../models/Equipment.js';
import { peakUsage } from '../utils/overlap.js';
import { localToUtc, formatLocalTime } from '../utils/time.js';

export async function approvedBookingsForVenue(venueId, startAt, endAt, excludeId) {
  const query = {
    venue: venueId,
    status: 'approved',
    startAt: { $lt: endAt },
    endAt: { $gt: startAt }
  };
  if (excludeId) query._id = { $ne: excludeId };
  return Booking.find(query).populate('venue requestedBy');
}

export async function equipmentAvailability(date, startTime, endTime) {
  const startAt = localToUtc(date, startTime);
  const endAt = localToUtc(date, endTime);
  const items = await Equipment.find({ isActive: true }).sort({ name: 1 });
  const results = [];
  for (const item of items) {
    const approved = await Booking.find({
      status: 'approved',
      startAt: { $lt: endAt },
      endAt: { $gt: startAt },
      'equipment.item': item._id
    });
    const useRows = approved.flatMap((booking) => {
      const line = booking.equipment.find((entry) => entry.item.toString() === item._id.toString());
      return line ? [{ startAt: booking.startAt, endAt: booking.endAt, quantity: line.quantity }] : [];
    });
    const inUse = peakUsage(useRows, startAt, endAt);
    results.push({
      id: item._id.toString(),
      name: item.name,
      total: item.totalQuantity,
      inUse,
      available: item.totalQuantity - inUse
    });
  }
  return results;
}

export function freeSlots(openTime, closeTime, approved) {
  const toMinutes = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
  const toTime = (minutes) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
  let cursor = toMinutes(openTime);
  const close = toMinutes(closeTime);
  const ranges = approved
    .map((booking) => ({ start: toMinutes(booking.startTime), end: toMinutes(booking.endTime) }))
    .sort((a, b) => a.start - b.start);
  const slots = [];
  for (const range of ranges) {
    if (range.start > cursor) slots.push({ startTime: toTime(cursor), endTime: toTime(range.start) });
    cursor = Math.max(cursor, range.end);
  }
  if (cursor < close) slots.push({ startTime: toTime(cursor), endTime: toTime(close) });
  return slots;
}
