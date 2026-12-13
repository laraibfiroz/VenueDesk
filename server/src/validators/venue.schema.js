import { z } from 'zod';
import { objectIdSchema, timeSchema } from './common.schema.js';

const venueFields = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500).optional().default(''),
  location: z.string().trim().min(2).max(120),
  capacity: z.number().int().min(1).max(5000),
  facilities: z.array(z.string().trim().min(1).max(40)).max(20).optional().default([]),
  openTime: timeSchema.optional().default('08:00'),
  closeTime: timeSchema.optional().default('20:00')
});

export const createVenueSchema = venueFields.refine((value) => value.closeTime > value.openTime, {
  message: 'Close time must be later than open time.',
  path: ['closeTime']
});

export const updateVenueSchema = venueFields.partial().extend({
  isActive: z.boolean().optional()
}).refine((value) => {
  if (value.openTime && value.closeTime) return value.closeTime > value.openTime;
  return true;
}, { message: 'Close time must be later than open time.', path: ['closeTime'] });

export const venueIdSchema = z.object({ id: objectIdSchema });

export const venueListSchema = z.object({
  search: z.string().trim().optional(),
  minCapacity: z.coerce.number().int().min(0).optional(),
  includeInactive: z.enum(['true', 'false']).optional()
});

export const venueAvailabilitySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD.')
});
