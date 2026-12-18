import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { User } from '../models/User.js';
import { asyncHandler, forbidden, unauthorized } from '../errors.js';

export function signToken(user) {
  return jwt.sign({ sub: String(user._id), role: user.role }, config.jwtSecret, { algorithm: 'HS256', expiresIn: config.jwtExpiresIn });
}

export const cookieOptions = () => ({
  httpOnly: true,                 // JavaScript in the page can never read the token
  sameSite: 'lax',
  secure: config.cookieSecure,    // HTTPS only in production
  maxAge: config.cookieMaxAgeMs,
  path: '/',
});

/** Reads the cookie, verifies it, and loads the *current* user from MongoDB (so role changes and deleted users apply at once). */
export const authenticate = asyncHandler(async (req, _res, next) => {
  const token = req.cookies?.[config.cookieName];
  if (token) {
    try {
      const payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
      const user = await User.findById(payload.sub);
      if (user) req.user = user;
    } catch { /* expired or tampered token: treated as logged out */ }
  }
  next();
});

export function requireAuth(req, _res, next) {
  next(req.user ? undefined : unauthorized());
}

export const requireRole = (...roles) => (req, _res, next) => {
  if (!req.user) return next(unauthorized());
  if (!roles.includes(req.user.role)) return next(forbidden(`This action is only available to ${roles.join(' or ')} accounts.`));
  next();
};
