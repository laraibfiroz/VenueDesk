import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { venueIdSchema, venueListSchema, createVenueSchema, updateVenueSchema, venueAvailabilitySchema } from '../validators/venue.schema.js';
import { listVenues, getVenue, createVenue, updateVenue, deleteVenue, getVenueAvailability } from '../controllers/venue.controller.js';

const router = Router();

router.get('/', authenticate, validate(venueListSchema, 'query'), listVenues);
router.get('/:id/availability', authenticate, validate(venueIdSchema, 'params'), validate(venueAvailabilitySchema, 'query'), getVenueAvailability);
router.get('/:id', authenticate, validate(venueIdSchema, 'params'), getVenue);
router.post('/', authenticate, authorize('coordinator'), validate(createVenueSchema, 'body'), createVenue);
router.put('/:id', authenticate, authorize('coordinator'), validate(venueIdSchema, 'params'), validate(updateVenueSchema, 'body'), updateVenue);
router.delete('/:id', authenticate, authorize('coordinator'), validate(venueIdSchema, 'params'), deleteVenue);

export default router;
