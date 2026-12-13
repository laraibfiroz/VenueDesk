import { Booking } from '../models/Booking.js';
import { localToUtc, formatLocalDate, formatLocalTime } from '../utils/time.js';

export async function memberSummary(user) {
  const counts = { pending: 0, approved: 0, rejected: 0, cancelled: 0 };
  const rows = await Booking.aggregate([
    { $match: { requestedBy: user._id } },
    { $group: { _id: '$status', count: { $sum: 1 } } }
  ]);
  for (const row of rows) if (row._id in counts) counts[row._id] = row.count;
  const upcomingDocs = await Booking.find({
    requestedBy: user._id,
    status: 'approved',
    startAt: { $gte: new Date() }
  }).populate('venue equipment.item').sort({ startAt: 1 }).limit(5);
  const upcoming = upcomingDocs.map((booking) => {
    const value = booking.toJSON();
    if (value.requestedBy) delete value.requestedBy.email;
    return value;
  });
  return {
    role: 'member',
    counts,
    upcoming
  };
}

export async function coordinatorSummary() {
  const pendingCount = await Booking.countDocuments({ status: 'pending' });
  const statusRows = await Booking.aggregate([
    { $group: { _id: '$status', count: { $sum: 1 } } }
  ]);
  const statusCounts = { pending: 0, approved: 0, rejected: 0, cancelled: 0 };
  for (const row of statusRows) if (row._id in statusCounts) statusCounts[row._id] = row.count;
  const today = formatLocalDate(new Date());
  const todayDocs = await Booking.find({
    status: 'approved',
    startAt: { $gte: localToUtc(today, '00:00'), $lt: localToUtc(today, '23:59') }
  }).populate('venue requestedBy equipment.item').sort({ startAt: 1 });
  const now = new Date();
  const in30 = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const usage = await Booking.aggregate([
    { $match: { status: 'approved', startAt: { $gte: now, $lt: in30 } } },
    { $group: {
      _id: '$venue',
      bookings: { $sum: 1 },
      milliseconds: { $sum: { $subtract: ['$endAt', '$startAt'] } }
    } },
    { $lookup: { from: 'venues', localField: '_id', foreignField: '_id', as: 'venue' } },
    { $unwind: '$venue' },
    { $project: { _id: 0, venueId: '$_id', name: '$venue.name', bookings: 1, hours: { $divide: ['$milliseconds', 3600000] } } },
    { $sort: { hours: -1 } },
    { $limit: 5 }
  ]);
  return {
    role: 'coordinator',
    pendingCount,
    statusCounts,
    today: todayDocs.map((booking) => booking.toJSON()),
    venueUsage: usage.map((row) => ({
      venueId: row.venueId.toString(),
      name: row.name,
      bookings: row.bookings,
      hours: Number(row.hours.toFixed(2))
    }))
  };
}
