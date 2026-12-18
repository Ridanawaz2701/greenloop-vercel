import { forbidden, ApiError } from '../errors.js';
import { config } from '../config.js';

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * CSRF defence for cookie authentication, in three layers:
 *  1. the cookie is SameSite=Lax (not sent on cross-site POST/PUT/PATCH/DELETE),
 *  2. a browser that does send an Origin header must send our own origin (or one listed in ALLOWED_ORIGINS),
 *  3. bodies must be application/json, which a cross-site <form> cannot send (see requireJson).
 */
export function originGuard(req, _res, next) {
  if (SAFE.has(req.method)) return next();
  const origin = req.get('origin');
  if (!origin) return next();   // curl, Postman, tests: not a browser, so not a CSRF vector
  try {
    if (new URL(origin).host === req.get('host') || config.allowedOrigins.includes(origin)) return next();
  } catch { /* fall through */ }
  next(forbidden('Cross-site requests are not allowed.'));
}

export function requireJson(req, _res, next) {
  if (SAFE.has(req.method) || req.method === 'DELETE') return next();
  const hasBody = Number(req.get('content-length') || 0) > 0 || req.get('transfer-encoding');
  if (hasBody && !req.is('application/json')) {
    return next(new ApiError(415, 'Send the request body as application/json.', { code: 'unsupported_media_type' }));
  }
  next();
}
