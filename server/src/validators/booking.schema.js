import { z } from 'zod';
import { objectIdSchema, dateSchema, timeSchema, paginationSchema } from './common.schema.js';

export const createBookingSchema = z.object({
  venueId: objectIdSchema,
  title: z.string().trim().min(3).max(100),
  purpose: z.string().trim().max(500).optional().default(''),
  attendees: z.number().int().min(1),
  date: dateSchema,
  startTime: timeSchema,
  endTime: timeSchema,
  equipment: z.array(z.object({
    equipmentId: objectIdSchema,
    quantity: z.number().int().min(1).max(100)
  })).max(10).default([])
}).refine((value) => {
  const ids = value.equipment.map((line) => line.equipmentId);
  return new Set(ids).size === ids.length;
}, { message: 'Equipment items cannot be duplicated.', path: ['equipment'] });

export const bookingIdSchema = z.object({ id: objectIdSchema });

export const decisionSchema = z.object({
  note: z.string().trim().max(300).optional().default('')
});

export const rejectSchema = z.object({
  note: z.string().trim().min(3).max(300)
});

export const cancelSchema = z.object({
  note: z.string().trim().max(300).optional().default('')
});

export const bookingListSchema = paginationSchema.extend({
  status: z.enum(['pending', 'approved', 'rejected', 'cancelled']).optional(),
  venueId: objectIdSchema.optional(),
  dateFrom: dateSchema.optional(),
  dateTo: dateSchema.optional(),
  search: z.string().trim().optional(),
  sort: z.enum(['createdAt', '-createdAt', 'startAt', '-startAt']).optional().default('-createdAt'),
  mine: z.enum(['true', 'false']).optional()
});
