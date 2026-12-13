import { Booking } from '../models/Booking.js';
import { AppError } from '../utils/AppError.js';
import { escapeRegex } from '../utils/escapeRegex.js';
import { localToUtc } from '../utils/time.js';
import { paginationMeta } from '../utils/pagination.js';
import { createPendingBooking, approveBooking } from '../services/booking.service.js';

function serializeBooking(booking, viewer) {
  const value = booking.toJSON();
  if (viewer.role !== 'coordinator' && value.requestedBy) delete value.requestedBy.email;
  return value;
}

export async function createBooking(req, res) {
  const booking = await createPendingBooking(req.user, req.validated.body);
  res.status(201).json({ data: serializeBooking(booking, req.user) });
}

export async function listBookings(req, res) {
  const query = req.validated.query;
  const filter = {};
  if (req.user.role !== 'coordinator' || query.mine === 'true') filter.requestedBy = req.user._id;
  if (query.status) filter.status = query.status;
  if (query.venueId) filter.venue = query.venueId;
  if (query.search) filter.title = { $regex: escapeRegex(query.search), $options: 'i' };
  if (query.dateFrom || query.dateTo) {
    filter.startAt = {};
    if (query.dateFrom) filter.startAt.$gte = localToUtc(query.dateFrom, '00:00');
    if (query.dateTo) filter.startAt.$lte = localToUtc(query.dateTo, '23:59');
  }
  const total = await Booking.countDocuments(filter);
  const sort = query.sort === 'createdAt' ? { createdAt: 1 }
    : query.sort === '-createdAt' ? { createdAt: -1 }
    : query.sort === 'startAt' ? { startAt: 1 }
    : { startAt: -1 };
  const bookings = await Booking.find(filter)
    .populate('venue requestedBy equipment.item')
    .sort(sort)
    .skip((query.page - 1) * query.limit)
    .limit(query.limit);
  res.json({
    data: bookings.map((booking) => serializeBooking(booking, req.user)),
    pagination: paginationMeta(query.page, query.limit, total)
  });
}

export async function getBooking(req, res) {
  const booking = await Booking.findById(req.validated.params.id).populate('venue requestedBy equipment.item decidedBy');
  if (!booking) throw new AppError(404, 'NOT_FOUND', 'Booking not found.');
  if (req.user.role !== 'coordinator' && booking.requestedBy._id.toString() !== req.user._id.toString()) {
    throw new AppError(404, 'NOT_FOUND', 'Booking not found.');
  }
  res.json({ data: serializeBooking(booking, req.user) });
}

export async function approveBookingAction(req, res) {
  const booking = await approveBooking(req.validated.params.id, req.user, req.validated.body.note);
  res.json({ data: serializeBooking(booking, req.user) });
}

export async function rejectBooking(req, res) {
  const booking = await Booking.findById(req.validated.params.id);
  if (!booking) throw new AppError(404, 'NOT_FOUND', 'Booking not found.');
  if (booking.status !== 'pending') throw new AppError(409, 'INVALID_STATUS_TRANSITION', 'This booking cannot be rejected from its current status.');
  booking.status = 'rejected';
  booking.decisionNote = req.validated.body.note;
  booking.decidedBy = req.user._id;
  booking.decidedAt = new Date();
  await booking.save();
  const populated = await Booking.findById(booking._id).populate('venue requestedBy equipment.item decidedBy');
  res.json({ data: serializeBooking(populated, req.user) });
}

export async function cancelBooking(req, res) {
  const booking = await Booking.findById(req.validated.params.id).populate('venue requestedBy equipment.item decidedBy');
  if (!booking) throw new AppError(404, 'NOT_FOUND', 'Booking not found.');
  const owner = booking.requestedBy._id.toString() === req.user._id.toString();
  if (!owner && req.user.role !== 'coordinator') throw new AppError(404, 'NOT_FOUND', 'Booking not found.');
  if (!['pending', 'approved'].includes(booking.status)) throw new AppError(409, 'INVALID_STATUS_TRANSITION', 'This booking cannot be cancelled from its current status.');
  if (booking.startAt <= new Date()) throw new AppError(409, 'INVALID_STATUS_TRANSITION', 'A booking that has started cannot be cancelled.');
  if (!owner && req.user.role === 'coordinator' && req.validated.body.note.trim().length < 3) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Please correct the highlighted fields.', [{ field: 'note', message: 'Coordinator cancellation requires a note of 3–300 characters.' }]);
  }
  booking.status = 'cancelled';
  booking.decisionNote = req.validated.body.note;
  booking.decidedBy = req.user._id;
  booking.decidedAt = new Date();
  await booking.save();
  const populated = await Booking.findById(booking._id).populate('venue requestedBy equipment.item decidedBy');
  res.json({ data: serializeBooking(populated, req.user) });
}
