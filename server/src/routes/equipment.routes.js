import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { createEquipmentSchema, updateEquipmentSchema, equipmentIdSchema, equipmentListSchema } from '../validators/equipment.schema.js';
import { z } from 'zod';
import { listEquipment, createEquipment, updateEquipment, deleteEquipment, getEquipmentAvailability } from '../controllers/equipment.controller.js';

const router = Router();
const availabilitySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string(),
  endTime: z.string()
});

router.get('/availability', authenticate, validate(availabilitySchema, 'query'), getEquipmentAvailability);
router.get('/', authenticate, validate(equipmentListSchema, 'query'), listEquipment);
router.post('/', authenticate, authorize('coordinator'), validate(createEquipmentSchema, 'body'), createEquipment);
router.put('/:id', authenticate, authorize('coordinator'), validate(equipmentIdSchema, 'params'), validate(updateEquipmentSchema, 'body'), updateEquipment);
router.delete('/:id', authenticate, authorize('coordinator'), validate(equipmentIdSchema, 'params'), deleteEquipment);

export default router;
