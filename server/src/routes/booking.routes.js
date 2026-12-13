import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { createBookingSchema, bookingIdSchema, decisionSchema, rejectSchema, cancelSchema, bookingListSchema } from '../validators/booking.schema.js';
import { createBooking, listBookings, getBooking, approveBookingAction, rejectBooking, cancelBooking } from '../controllers/booking.controller.js';

const router = Router();

router.post('/', authenticate, validate(createBookingSchema, 'body'), createBooking);
router.get('/', authenticate, validate(bookingListSchema, 'query'), listBookings);
router.get('/:id', authenticate, validate(bookingIdSchema, 'params'), getBooking);
router.patch('/:id/approve', authenticate, authorize('coordinator'), validate(bookingIdSchema, 'params'), validate(decisionSchema, 'body'), approveBookingAction);
router.patch('/:id/reject', authenticate, authorize('coordinator'), validate(bookingIdSchema, 'params'), validate(rejectSchema, 'body'), rejectBooking);
router.patch('/:id/cancel', authenticate, validate(bookingIdSchema, 'params'), validate(cancelSchema, 'body'), cancelBooking);

export default router;
