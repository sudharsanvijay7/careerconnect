import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import routes from './routes';
import { env } from './config/env';
import { errorHandler, notFound } from './middleware/errorHandler';

export function createApp() {
  const app = express();

  // Render/Netlify sit behind proxies; needed for secure cookies and correct client IPs
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(
    helmet({
      // The frontend (different origin) loads avatars/logos served by this API
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  app.use(
    cors({
      origin(origin, cb) {
        // Allow non-browser clients (no Origin header) and whitelisted frontends only
        // Disallowed origins simply get no CORS headers (the browser blocks the call); no 500s/log noise
        cb(null, !origin || env.clientOrigins.includes(origin));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    }),
  );

  if (!env.isTest) {
    app.use(morgan(env.isProd ? 'combined' : 'dev'));
    app.use(
      rateLimit({
        windowMs: 60 * 1000,
        limit: 300,
        standardHeaders: 'draft-7',
        legacyHeaders: false,
        message: { success: false, message: 'Too many requests. Please slow down.' },
      }),
    );
  }

  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  // Liveness (used by Render): process is up. Never touches the DB so a DB blip can't cause restart loops.
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', uptime: process.uptime() });
  });
  // Readiness: also reports database connectivity (503 when the DB is not connected).
  app.get('/api/health', (_req, res) => {
    const dbUp = mongoose.connection.readyState === 1;
    res.status(dbUp || env.isTest ? 200 : 503).json({
      status: dbUp ? 'ok' : 'degraded',
      database: dbUp ? 'connected' : 'disconnected',
      env: env.NODE_ENV,
    });
  });

  app.use('/api', routes);
  app.use(notFound);
  app.use(errorHandler);

  return app;
}

export default createApp();
