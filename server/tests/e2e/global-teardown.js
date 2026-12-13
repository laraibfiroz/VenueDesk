import mongoose from 'mongoose';
import { Booking } from '../../src/models/Booking.js';
import { Equipment } from '../../src/models/Equipment.js';
import { User } from '../../src/models/User.js';
import { Venue } from '../../src/models/Venue.js';
import { getTestDatabaseUri } from './test-database.js';

export default async function globalTeardown() {
  await mongoose.connect(getTestDatabaseUri(), { serverSelectionTimeoutMS: 10000 });
  try {
    await Promise.all([
      Booking.deleteMany({}),
      User.deleteMany({}),
      Venue.deleteMany({}),
      Equipment.deleteMany({})
    ]);
  } finally {
    await mongoose.disconnect();
  }
}
