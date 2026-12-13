import { Router } from 'express';
import { config } from '../config/env.js';

const router = Router();

router.get('/config', (req, res) => {
  res.json({
    data: {
      timezone: config.APP_TIMEZONE,
      slotMinutes: 30,
      maxBookingHours: config.MAX_BOOKING_HOURS,
      minLeadMinutes: config.MIN_LEAD_MINUTES,
      maxAdvanceDays: config.MAX_ADVANCE_DAYS
    }
  });
});

export default router;
