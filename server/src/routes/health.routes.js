import { Router } from 'express';
import mongoose from 'mongoose';
import { config } from '../config/env.js';

const router = Router();

router.get('/health', (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({
    data: {
      status: connected ? 'ok' : 'degraded',
      database: connected ? 'connected' : 'disconnected',
      uptimeSeconds: Math.floor(process.uptime())
    }
  });
});

export default router;
