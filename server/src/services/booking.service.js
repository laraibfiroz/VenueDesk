import mongoose from 'mongoose';
import { Booking } from '../models/Booking.js';
import { Venue } from '../models/Venue.js';
import { Equipment } from '../models/Equipment.js';
import { config } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { localToUtc, formatLocalDate, formatLocalTime, isThirtyMinuteGrid } from '../utils/time.js';
import { overlaps, peakUsage } from '../utils/overlap.js';

function minutes(time) {
  return Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
}

export async function checkVenueConflict(venueId, startAt, endAt, excludeId, session) {
  const query = {
    venue: venueId,
    status: 'approved',
    startAt: { $lt: endAt },
    endAt: { $gt: startAt }
  };
  if (excludeId) query._id = { $ne: excludeId };
  let find = Booking.find(query);
  if (session) find = find.session(session);
  const conflicts = await find.sort({ startAt: 1 });
  return conflicts;
}

export async function checkEquipmentAvailability(equipmentLines, startAt, endAt, excludeBookingId, session) {
  const unavailable = [];
  for (const line of equipmentLines) {
    const item = line.item && line.item._id ? line.item : await Equipment.findById(line.equipmentId);
    if (!item) continue;
    const query = {
      status: 'approved',
      startAt: { $lt: endAt },
      endAt: { $gt: startAt },
      'equipment.item': item._id
    };
    if (excludeBookingId) query._id = { $ne: excludeBookingId };
    let find = Booking.find(query);
    if (session) find = find.session(session);
    const approved = await find;
    const useRows = approved.flatMap((booking) => {
      const bookingLine = booking.equipment.find((entry) => entry.item.toString() === item._id.toString());
      return bookingLine ? [{ startAt: booking.startAt, endAt: booking.endAt, quantity: bookingLine.quantity }] : [];
    });
    const inUse = peakUsage(useRows, startAt, endAt);
    const available = item.totalQuantity - inUse;
    if (line.quantity > available) {
      unavailable.push({
        equipmentId: item._id.toString(),
        name: item.name,
        requested: line.quantity,
        available
      });
    }
  }
  return unavailable;
}

export async function createPendingBooking(user, body) {
  if (!isThirtyMinuteGrid(body.startTime) || !isThirtyMinuteGrid(body.endTime)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Please correct the highlighted fields.', [
      { field: 'startTime', message: 'Time must be on a 30-minute grid.' }
    ]);
  }
  const startAt = localToUtc(body.date, body.startTime);
  const endAt = localToUtc(body.date, body.endTime);
  if (endAt <= startAt) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Please correct the highlighted fields.', [
      { field: 'endTime', message: 'End time must be after start time.' }
    ]);
  }
  const durationMinutes = (endAt.getTime() - startAt.getTime()) / 60000;
  if (durationMinutes < 30) throw new AppError(400, 'VALIDATION_ERROR', 'Please correct the highlighted fields.', [{ field: 'endTime', message: 'Booking must be at least 30 minutes.' }]);
  if (durationMinutes > config.MAX_BOOKING_HOURS * 60) throw new AppError(400, 'VALIDATION_ERROR', 'Please correct the highlighted fields.', [{ field: 'endTime', message: `Booking cannot exceed ${config.MAX_BOOKING_HOURS} hours.` }]);

  const venue = await Venue.findById(body.venueId);
  if (!venue) throw new AppError(404, 'NOT_FOUND', 'Venue not found.');
  if (!venue.isActive) throw new AppError(409, 'VENUE_INACTIVE', 'This venue is inactive.');
  if (body.attendees > venue.capacity) throw new AppError(400, 'VALIDATION_ERROR', 'Please correct the highlighted fields.', [{ field: 'attendees', message: `Attendees cannot exceed venue capacity (${venue.capacity}).` }]);
  if (minutes(body.startTime) < minutes(venue.openTime) || minutes(body.endTime) > minutes(venue.closeTime)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Please correct the highlighted fields.', [{ field: 'startTime', message: `Booking must be within venue hours (${venue.openTime}–${venue.closeTime}).` }]);
  }

  const now = Date.now();
  const leadMs = config.MIN_LEAD_MINUTES * 60 * 1000;
  if (startAt.getTime() < now + leadMs) throw new AppError(400, 'VALIDATION_ERROR', 'Please correct the highlighted fields.', [{ field: 'startTime', message: `Start time must be at least ${config.MIN_LEAD_MINUTES} minutes from now.` }]);
  const maxDate = new Date(now + config.MAX_ADVANCE_DAYS * 24 * 60 * 60 * 1000);
  if (startAt > maxDate) throw new AppError(400, 'VALIDATION_ERROR', 'Please correct the highlighted fields.', [{ field: 'date', message: `Booking cannot be more than ${config.MAX_ADVANCE_DAYS} days ahead.` }]);

  const normalizedEquipment = [];
  for (const line of body.equipment) {
    const item = await Equipment.findById(line.equipmentId);
    if (!item) throw new AppError(404, 'NOT_FOUND', 'Equipment not found.');
    if (!item.isActive) throw new AppError(400, 'VALIDATION_ERROR', 'Please correct the highlighted fields.', [{ field: 'equipment', message: `${item.name} is inactive.` }]);
    if (line.quantity > item.totalQuantity) throw new AppError(400, 'VALIDATION_ERROR', 'Please correct the highlighted fields.', [{ field: 'equipment', message: `Requested quantity exceeds total quantity for ${item.name}.` }]);
    normalizedEquipment.push({ item, quantity: line.quantity, equipmentId: line.equipmentId });
  }

  const conflicts = await checkVenueConflict(venue._id, startAt, endAt);
  if (conflicts.length) {
    throw new AppError(409, 'BOOKING_OVERLAP', 'This venue is already booked for part of this time.', {
      conflicts: conflicts.map((booking) => ({
        id: booking.id,
        title: booking.title,
        date: formatLocalDate(booking.startAt),
        startTime: formatLocalTime(booking.startAt),
        endTime: formatLocalTime(booking.endAt)
      }))
    });
  }

  const unavailable = await checkEquipmentAvailability(
    normalizedEquipment.map((line) => ({ item: line.item, quantity: line.quantity, equipmentId: line.equipmentId })),
    startAt,
    endAt
  );
  if (unavailable.length) {
    throw new AppError(409, 'EQUIPMENT_UNAVAILABLE', 'Not enough equipment is available for this time.', { items: unavailable });
  }

  const booking = await Booking.create({
    venue: venue._id,
    requestedBy: user._id,
    title: body.title,
    purpose: body.purpose,
    attendees: body.attendees,
    startAt,
    endAt,
    equipment: normalizedEquipment.map((line) => ({ item: line.item, quantity: line.quantity }))
  });
  return Booking.findById(booking._id).populate('venue requestedBy equipment.item');
}

export async function approveBooking(bookingId, coordinator, note) {
  const session = await mongoose.startSession();
  let result;
  await session.withTransaction(async () => {
    const booking = await Booking.findById(bookingId).session(session).populate('venue equipment.item');
    if (!booking) throw new AppError(404, 'NOT_FOUND', 'Booking not found.');
    if (booking.status !== 'pending') throw new AppError(409, 'INVALID_STATUS_TRANSITION', 'This booking cannot be approved from its current status.');
    if (booking.startAt <= new Date()) throw new AppError(409, 'INVALID_STATUS_TRANSITION', 'Past bookings cannot be approved.');
    if (!booking.venue.isActive) throw new AppError(409, 'VENUE_INACTIVE', 'This venue is inactive.');

    const conflicts = await checkVenueConflict(booking.venue._id, booking.startAt, booking.endAt, booking._id, session);
    if (conflicts.length) {
      throw new AppError(409, 'BOOKING_OVERLAP', 'This venue is already booked for part of this time.', {
        conflicts: conflicts.map((item) => ({ id: item.id, title: item.title, date: formatLocalDate(item.startAt), startTime: formatLocalTime(item.startAt), endTime: formatLocalTime(item.endAt) }))
      });
    }
    const unavailable = await checkEquipmentAvailability(
      booking.equipment.map((line) => ({ item: line.item, quantity: line.quantity })),
      booking.startAt,
      booking.endAt,
      booking._id,
      session
    );
    if (unavailable.length) throw new AppError(409, 'EQUIPMENT_UNAVAILABLE', 'Not enough equipment is available for this time.', { items: unavailable });

    await Venue.updateOne({ _id: booking.venue._id }, { $inc: { bookingVersion: 1 } }).session(session);
    for (const line of booking.equipment) {
      await Equipment.updateOne({ _id: line.item._id }, { $inc: { bookingVersion: 1 } }).session(session);
    }
    booking.status = 'approved';
    booking.decisionNote = note;
    booking.decidedBy = coordinator._id;
    booking.decidedAt = new Date();
    await booking.save({ session });
    result = booking;
  });
  await session.endSession();
  if (!result) throw new AppError(409, 'INVALID_STATUS_TRANSITION', 'Approval could not be completed.');
  return Booking.findById(result._id).populate('venue requestedBy equipment.item decidedBy');
}
