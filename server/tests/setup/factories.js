import bcrypt from 'bcryptjs';
import { User } from '../../src/models/User.js';
import { Venue } from '../../src/models/Venue.js';
import { Equipment } from '../../src/models/Equipment.js';

export async function createUser(overrides = {}) {
  return User.create({
    name: overrides.name || 'Test Member',
    email: overrides.email || `member-${Date.now()}-${Math.random()}@test.local`,
    passwordHash: overrides.passwordHash || await bcrypt.hash(overrides.password || 'Password123', 10),
    role: overrides.role || 'member'
  });
}

export async function createVenue(overrides = {}) {
  return Venue.create({
    name: overrides.name || `Venue ${Math.random()}`,
    location: overrides.location || 'Test Building',
    capacity: overrides.capacity || 100,
    facilities: overrides.facilities || [],
    openTime: overrides.openTime || '08:00',
    closeTime: overrides.closeTime || '20:00',
    isActive: overrides.isActive ?? true
  });
}

export async function createEquipment(overrides = {}) {
  return Equipment.create({
    name: overrides.name || `Equipment ${Math.random()}`,
    totalQuantity: overrides.totalQuantity ?? 4,
    isActive: overrides.isActive ?? true
  });
}
