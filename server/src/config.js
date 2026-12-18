// All configuration comes from environment variables (see server/.env.example).
// Nothing secret is hard-coded: in production a missing JWT_SECRET stops the server.
import 'dotenv/config';
import crypto from 'node:crypto';

const env = process.env.NODE_ENV || 'development';

let jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret || jwtSecret.length < 16) {
  if (env === 'production') {
    throw new Error('JWT_SECRET must be set (16+ characters) when NODE_ENV=production.');
  }
  jwtSecret = crypto.randomBytes(32).toString('hex');
  if (env !== 'test') {
    console.warn('[config] JWT_SECRET is not set: using a random secret for this run (logins end when the server restarts).');
  }
}

const mongoUri =
  env === 'test'
    ? process.env.MONGODB_URI_TEST || 'mongodb://127.0.0.1:27017/greenloop_test'
    : process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/greenloop';

export const config = {
  env,
  isProd: env === 'production',
  isTest: env === 'test',
  port: Number(process.env.PORT) || 5000,
  mongoUri,
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  cookieName: 'gl_token',
  // Cookies are HTTPS-only in production. Set COOKIE_SECURE=false only to try the production build over plain http://localhost.
  cookieSecure: process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === 'true' : env === 'production',
  cookieMaxAgeMs: 7 * 24 * 60 * 60 * 1000,
  bcryptRounds: env === 'test' ? 4 : Number(process.env.BCRYPT_ROUNDS) || 12,
  // Extra origins allowed to call the API from a browser (comma separated). Same-origin is always allowed.
  allowedOrigins: (process.env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean),
  authRateLimitMax: Number(process.env.AUTH_RATE_LIMIT_MAX) || 30,
  autoSeed: process.env.AUTO_SEED === 'true',
  seedPassword: process.env.SEED_PASSWORD || 'Demo@12345',
};
