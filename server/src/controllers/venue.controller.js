import { Venue } from '../models/Venue.js';
import { Booking } from '../models/Booking.js';
import { AppError } from '../utils/AppError.js';
import { escapeRegex } from '../utils/escapeRegex.js';
import { localToUtc } from '../utils/time.js';
import { freeSlots } from '../services/availability.service.js';

export async function listVenues(req, res) {
  const { search, minCapacity, includeInactive } = req.validated.query;
  const filter = {};
  if (search) filter.$or = [
    { name: { $regex: escapeRegex(search), $options: 'i' } },
    { location: { $regex: escapeRegex(search), $options: 'i' } }
  ];
  if (minCapacity) filter.capacity = { $gte: minCapacity };
  if (!(req.user?.role === 'coordinator' && includeInactive === 'true')) filter.isActive = true;
  const venues = await Venue.find(filter).collation({ locale: 'en', strength: 2 }).sort({ name: 1 });
  res.json({ data: venues });
}

export async function getVenue(req, res) {
  const venue = await Venue.findById(req.validated.params.id);
  if (!venue || (!venue.isActive && req.user?.role !== 'coordinator')) {
    throw new AppError(404, 'NOT_FOUND', 'Venue not found.');
  }
  res.json({ data: venue });
}

export async function createVenue(req, res) {
  const venue = await Venue.create(req.validated.body);
  res.status(201).json({ data: venue });
}

export async function updateVenue(req, res) {
  const venue = await Venue.findById(req.validated.params.id);
  if (!venue) throw new AppError(404, 'NOT_FOUND', 'Venue not found.');
  const openTime = req.validated.body.openTime ?? venue.openTime;
  const closeTime = req.validated.body.closeTime ?? venue.closeTime;
  if (closeTime <= openTime) throw new AppError(400, 'VALIDATION_ERROR', 'Please correct the highlighted fields.', [{ field: 'closeTime', message: 'Close time must be later than open time.' }]);
  Object.assign(venue, req.validated.body);
  await venue.save();
  res.json({ data: venue });
}

export async function deleteVenue(req, res) {
  const venue = await Venue.findById(req.validated.params.id);
  if (!venue) throw new AppError(404, 'NOT_FOUND', 'Venue not found.');
  venue.isActive = false;
  await venue.save();
  res.json({ data: venue });
}

export async function getVenueAvailability(req, res) {
  const venue = await Venue.findById(req.validated.params.id);
  if (!venue || (!venue.isActive && req.user?.role !== 'coordinator')) {
    throw new AppError(404, 'NOT_FOUND', 'Venue not found.');
  }
  const date = req.validated.query.date;
  const dayStart = localToUtc(date, '00:00');
  const dayEnd = localToUtc(date, '23:59');
  const approved = await Booking.find({
    venue: venue._id,
    status: 'approved',
    startAt: { $lt: dayEnd },
    endAt: { $gt: dayStart }
  }).populate('venue', 'name location');
  const approvedOutput = approved.map((booking) => ({
    id: booking.id,
    title: booking.title,
    startTime: booking.startTime,
    endTime: booking.endTime
  }));
  const myPending = req.user ? await Booking.find({
    venue: venue._id,
    requestedBy: req.user._id,
    status: 'pending',
    startAt: { $lt: dayEnd },
    endAt: { $gt: dayStart }
  }) : [];
  res.json({
    data: {
      venue: { id: venue.id, name: venue.name, openTime: venue.openTime, closeTime: venue.closeTime, capacity: venue.capacity },
      date,
      approved: approvedOutput,
      myPending: myPending.map((booking) => ({
        id: booking.id,
        title: booking.title,
        startTime: booking.startTime,
        endTime: booking.endTime
      })),
      freeSlots: freeSlots(venue.openTime, venue.closeTime, approvedOutput)
    }
  });
}
