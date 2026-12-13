import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { getDashboard } from '../controllers/dashboard.controller.js';

const router = Router();
router.get('/summary', authenticate, getDashboard);
export default router;
