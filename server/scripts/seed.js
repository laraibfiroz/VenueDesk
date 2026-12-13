import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { DateTime } from 'luxon';
import { config } from '../src/config/env.js';
import { connectDb, disconnectDb } from '../src/config/db.js';
import { User } from '../src/models/User.js';
import { Venue } from '../src/models/Venue.js';
import { Equipment } from '../src/models/Equipment.js';
import { Booking } from '../src/models/Booking.js';

if (config.NODE_ENV === 'production' && !process.argv.includes('--force')) {
  console.error('Refusing to seed production without --force.');
  process.exit(1);
}

await connectDb();
await Promise.all([
  Booking.deleteMany({}),
  User.deleteMany({}),
  Venue.deleteMany({}),
  Equipment.deleteMany({})
]);

const passwordHash = async (password) => bcrypt.hash(password, 10);
const users = await User.insertMany([
  { name: 'Campus Coordinator', email: 'coordinator@venuedesk.test', passwordHash: await passwordHash('Coordinator123'), role: 'coordinator' },
  { name: 'Aarav Sharma', email: 'member@venuedesk.test', passwordHash: await passwordHash('Member12345'), role: 'member' },
  { name: 'Ananya Rao', email: 'ananya@venuedesk.test', passwordHash: await passwordHash('Member12345'), role: 'member' },
  { name: 'Rohan Mehta', email: 'rohan@venuedesk.test', passwordHash: await passwordHash('Member12345'), role: 'member' }
]);
const byEmail = Object.fromEntries(users.map((user) => [user.email, user]));

const venues = await Venue.insertMany([
  { name: 'Seminar Hall', capacity: 200, location: 'Block A, Ground Floor', openTime: '08:00', closeTime: '20:00', facilities: ['Projector screen', 'Sound system', 'Air conditioning', 'Stage'], description: '' },
  { name: 'Computer Lab 1', capacity: 60, location: 'Block C, 1st Floor', openTime: '08:00', closeTime: '18:00', facilities: ['60 PCs', 'Projector screen', 'Air conditioning'], description: '' },
  { name: 'Computer Lab 2', capacity: 40, location: 'Block C, 2nd Floor', openTime: '08:00', closeTime: '18:00', facilities: ['40 PCs', 'Whiteboard'], description: '' },
  { name: 'Auditorium', capacity: 500, location: 'Main Building', openTime: '09:00', closeTime: '21:00', facilities: ['Stage', 'Sound system', 'Green room', 'Air conditioning'], description: '' },
  { name: 'Meeting Room A', capacity: 15, location: 'Admin Block, 1st Floor', openTime: '09:00', closeTime: '18:00', facilities: ['Whiteboard', 'TV screen'], description: '' },
  { name: 'Open Air Stage', capacity: 300, location: 'Central Lawn', openTime: '10:00', closeTime: '18:00', facilities: ['Stage', 'Power sockets'], description: '' },
  { name: 'Old Library Hall', capacity: 80, location: 'Old Block', openTime: '09:00', closeTime: '17:00', facilities: ['Reading tables'], description: '', isActive: false }
]);
const venueByName = Object.fromEntries(venues.map((venue) => [venue.name, venue]));

const equipment = await Equipment.insertMany([
  { name: 'Projector', description: '', totalQuantity: 4 },
  { name: 'Wireless Microphone', description: '', totalQuantity: 6 },
  { name: 'PA Speaker', description: '', totalQuantity: 3 },
  { name: 'Extension Board', description: '', totalQuantity: 10 },
  { name: 'Camera Tripod', description: '', totalQuantity: 2 },
  { name: 'Portable Whiteboard', description: '', totalQuantity: 3 }
]);
const equipmentByName = Object.fromEntries(equipment.map((item) => [item.name, item]));

function at(offset, time) {
  const date = DateTime.now().setZone(config.APP_TIMEZONE).startOf('day').plus({ days: offset });
  return DateTime.fromISO(`${date.toFormat('yyyy-MM-dd')}T${time}`, { zone: config.APP_TIMEZONE }).toUTC().toJSDate();
}
const coordinator = byEmail['coordinator@venuedesk.test'];

async function addBooking(data) {
  const fields = {
    venue: venueByName[data.venue]._id,
    requestedBy: byEmail[data.by]._id,
    title: data.title,
    purpose: data.purpose ?? '',
    attendees: data.attendees,
    startAt: at(data.day, data.start),
    endAt: at(data.day, data.end),
    status: data.status,
    equipment: (data.equipment ?? []).map((line) => ({
      item: equipmentByName[line.name]._id,
      quantity: line.quantity
    }))
  };
  if (data.status !== 'pending') {
    fields.decidedBy = data.decidedBy ? byEmail[data.decidedBy]._id : coordinator._id;
    fields.decidedAt = new Date();
  }
  if (data.note) fields.decisionNote = data.note;
  await Booking.create(fields);
}

await addBooking({ venue: 'Seminar Hall', day: 1, start: '10:00', end: '13:00', status: 'approved', by: 'member@venuedesk.test', title: 'Web Dev Workshop (120 attendees)', attendees: 120, equipment: [{ name: 'Projector', quantity: 1 }, { name: 'Wireless Microphone', quantity: 2 }] });
await addBooking({ venue: 'Seminar Hall', day: 1, start: '14:00', end: '16:00', status: 'approved', by: 'ananya@venuedesk.test', title: 'Photography Club Talk (80)', attendees: 80, equipment: [{ name: 'Projector', quantity: 1 }] });
await addBooking({ venue: 'Seminar Hall', day: 1, start: '11:00', end: '12:30', status: 'pending', by: 'rohan@venuedesk.test', title: 'Debate Rehearsal (40)', attendees: 40 });
await addBooking({ venue: 'Computer Lab 1', day: 2, start: '09:00', end: '12:00', status: 'approved', by: 'member@venuedesk.test', title: 'Hackathon Round 1 (55)', attendees: 55 });
await addBooking({ venue: 'Computer Lab 1', day: 2, start: '13:00', end: '17:00', status: 'pending', by: 'ananya@venuedesk.test', title: 'Python Bootcamp (50)', attendees: 50, equipment: [{ name: 'Extension Board', quantity: 2 }] });
await addBooking({ venue: 'Auditorium', day: 3, start: '17:00', end: '20:00', status: 'approved', by: 'rohan@venuedesk.test', title: 'Cultural Night Rehearsal (300)', attendees: 300, equipment: [{ name: 'Projector', quantity: 2 }, { name: 'PA Speaker', quantity: 2 }, { name: 'Wireless Microphone', quantity: 4 }] });
await addBooking({ venue: 'Auditorium', day: 3, start: '18:00', end: '19:30', status: 'pending', by: 'member@venuedesk.test', title: 'Music Society Jam (60)', attendees: 60, equipment: [{ name: 'PA Speaker', quantity: 1 }] });
await addBooking({ venue: 'Seminar Hall', day: 3, start: '17:30', end: '19:00', status: 'approved', by: 'ananya@venuedesk.test', title: 'Quiz Night (100)', attendees: 100, equipment: [{ name: 'Projector', quantity: 2 }] });
await addBooking({ venue: 'Computer Lab 1', day: 3, start: '17:00', end: '18:00', status: 'pending', by: 'rohan@venuedesk.test', title: 'Slides Review (30)', attendees: 30, equipment: [{ name: 'Projector', quantity: 1 }] });
await addBooking({ venue: 'Meeting Room A', day: 1, start: '15:00', end: '16:00', status: 'pending', by: 'ananya@venuedesk.test', title: 'Core Team Sync (10)', attendees: 10 });
await addBooking({ venue: 'Seminar Hall', day: 5, start: '09:00', end: '11:00', status: 'rejected', by: 'rohan@venuedesk.test', title: 'Club Fair Setup (50)', attendees: 50, note: 'Hall reserved for the university exam briefing.' });
await addBooking({ venue: 'Computer Lab 2', day: 4, start: '10:00', end: '12:00', status: 'cancelled', by: 'member@venuedesk.test', title: 'Workshop (30)', attendees: 30 });
await addBooking({ venue: 'Seminar Hall', day: -3, start: '10:00', end: '12:00', status: 'approved', by: 'member@venuedesk.test', title: 'Orientation Session (150)', attendees: 150, equipment: [{ name: 'Projector', quantity: 1 }] });
await addBooking({ venue: 'Open Air Stage', day: 6, start: '16:00', end: '18:00', status: 'approved', by: 'ananya@venuedesk.test', title: 'Street Play Practice (40)', attendees: 40, equipment: [{ name: 'PA Speaker', quantity: 1 }] });

console.log('Seed complete.');
console.log(`Users: ${users.length}, Venues: ${venues.length}, Equipment: ${equipment.length}, Bookings: ${await Booking.countDocuments()}`);
console.log('Demo logins:');
console.log('Coordinator: coordinator@venuedesk.test / Coordinator123');
console.log('Member: member@venuedesk.test / Member12345');

await disconnectDb();
