import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import { config } from './config/env.js';
import apiRoutes from './routes/index.js';
import { globalLimiter } from './middleware/rateLimiters.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

export const app = express();

app.use(helmet());
app.use(cors({ origin: config.CLIENT_URL }));
app.use(express.json({ limit: '100kb' }));
if (config.NODE_ENV !== 'test') app.use(morgan('dev'));
app.use(globalLimiter);

app.use((req, res, next) => {
  req.validated = {};
  next();
});

app.use('/api', apiRoutes);

app.use(notFound);
app.use(errorHandler);
