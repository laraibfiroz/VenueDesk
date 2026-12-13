import { z } from 'zod';
import { DateTime } from 'luxon';

export const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid id');
export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10)
});
export const timeSchema = z.string().regex(/^([01]\d|2[0-3]):(00|30)$/, 'Time must be on a 30-minute grid.');
export const dateSchema = z.string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD.')
  .refine((value) => DateTime.fromISO(value, { zone: 'UTC' }).isValid, 'Date must be a valid calendar date.');
