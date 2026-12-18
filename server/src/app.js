import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import swaggerUi from 'swagger-ui-express';
import mongoose from 'mongoose';
import { config } from './config.js';
import { errorHandler, notFoundHandler } from './errors.js';
import { authenticate } from './middleware/auth.js';
import { originGuard, requireJson } from './middleware/security.js';
import { openapi } from './docs/openapi.js';
import authRoutes from './routes/auth.js';
import slotRoutes from './routes/slots.js';
import requestRoutes from './routes/requests.js';
import metaRoutes from './routes/meta.js';
import statsRoutes from './routes/stats.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const clientDist = path.resolve(here, '../../client/dist');

export function createApp({ authRateLimit = config.authRateLimitMax } = {}) {
  const app = express();
  app.disable('x-powered-by');
  if (config.isProd) app.set('trust proxy', 1);

  // API documentation (Swagger UI needs inline scripts, so it gets its own relaxed header set).
  app.get('/api/openapi.json', (_req, res) => res.json(openapi));
  app.use('/api/docs', helmet({ contentSecurityPolicy: false }), swaggerUi.serve, swaggerUi.setup(openapi, { customSiteTitle: 'GreenLoop API' }));

  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'"], imgSrc: ["'self'", 'data:'],
        fontSrc: ["'self'"], connectSrc: ["'self'"], objectSrc: ["'none'"], frameAncestors: ["'none'"],
        baseUri: ["'none'"], formAction: ["'self'"], upgradeInsecureRequests: config.cookieSecure ? [] : null,
      },
    },
    referrerPolicy: { policy: 'same-origin' },
  }));
  if (!config.isTest) app.use(morgan(config.isProd ? 'combined' : 'dev'));

  app.use(express.json({ limit: '20kb' }));
  app.use(cookieParser());

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, limit: authRateLimit, standardHeaders: 'draft-7', legacyHeaders: false,
    handler: (_req, res) => res.status(429).json({ ok: false, code: 'rate_limited', message: 'Too many attempts. Please wait a few minutes and try again.', errors: {} }),
  });

  app.get('/api/health', (_req, res) => res.json({ ok: true, db: mongoose.connection.readyState === 1 ? 'up' : 'down' }));

  app.use('/api', originGuard, requireJson, authenticate);
  app.use('/api/auth/login', authLimiter);
  app.use('/api/auth/register', authLimiter);
  app.use('/api/auth', authRoutes);
  app.use('/api/meta', metaRoutes);
  app.use('/api/slots', slotRoutes);
  app.use('/api/requests', requestRoutes);
  app.use('/api/stats', statsRoutes);
  app.use('/api', notFoundHandler);

  // In production the same server hands out the built React app.
  if (fs.existsSync(path.join(clientDist, 'index.html'))) {
    app.use(express.static(clientDist, { index: false, maxAge: '1h' }));
    app.get('*', (_req, res) => res.sendFile(path.join(clientDist, 'index.html')));
  }

  app.use(errorHandler);
  return app;
}
