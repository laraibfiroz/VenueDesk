import { Router } from 'express';
import healthRoutes from './health.routes.js';
import authRoutes from './auth.routes.js';
import configRoutes from './config.routes.js';
import venueRoutes from './venue.routes.js';
import equipmentRoutes from './equipment.routes.js';
import bookingRoutes from './booking.routes.js';
import dashboardRoutes from './dashboard.routes.js';

const router = Router();
router.use(healthRoutes);
router.use(configRoutes);
router.use('/auth', authRoutes);
router.use('/venues', venueRoutes);
router.use('/equipment', equipmentRoutes);
router.use('/bookings', bookingRoutes);
router.use('/dashboard', dashboardRoutes);

export default router;
