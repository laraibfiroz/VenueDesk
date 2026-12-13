import { z } from 'zod';
import { objectIdSchema } from './common.schema.js';

export const createEquipmentSchema = z.object({
  name: z.string().trim().min(2).max(60),
  description: z.string().trim().max(300).optional().default(''),
  totalQuantity: z.number().int().min(0).max(1000)
});

export const updateEquipmentSchema = z.object({
  name: z.string().trim().min(2).max(60).optional(),
  description: z.string().trim().max(300).optional(),
  totalQuantity: z.number().int().min(0).max(1000).optional(),
  isActive: z.boolean().optional()
});

export const equipmentIdSchema = z.object({ id: objectIdSchema });
export const equipmentListSchema = z.object({ includeInactive: z.enum(['true', 'false']).optional() });
