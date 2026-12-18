import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { config } from '../config.js';
import { User } from '../models/User.js';
import { asyncHandler, conflict, parse, unauthorized } from '../errors.js';
import { loginSchema, registerSchema } from '../validators/schemas.js';
import { cookieOptions, requireAuth, signToken } from '../middleware/auth.js';

const router = Router();
// Compared when the email is unknown so a missing account takes as long as a wrong password.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', config.bcryptRounds);

router.post('/register', asyncHandler(async (req, res) => {
  const { name, email, password } = parse(registerSchema, req.body);
  if (await User.exists({ email })) throw conflict('An account with that email already exists.', { errors: { email: 'An account with that email already exists.' } });
  const passwordHash = await bcrypt.hash(password, config.bcryptRounds);
  let user;
  try {
    user = await User.create({ name, email, passwordHash, role: 'resident' });   // always a resident
  } catch (e) {
    if (e.code === 11000) throw conflict('An account with that email already exists.', { errors: { email: 'An account with that email already exists.' } });
    throw e;
  }
  res.cookie(config.cookieName, signToken(user), cookieOptions());
  res.status(201).json({ ok: true, user: user.toJSON() });
}));

router.post('/login', asyncHandler(async (req, res) => {
  const { email, password } = parse(loginSchema, req.body);   // strings only: {"$ne": null} is rejected here
  const user = await User.findOne({ email }).select('+passwordHash');
  const good = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !good) throw unauthorized('Invalid email or password.');
  res.cookie(config.cookieName, signToken(user), cookieOptions());
  res.json({ ok: true, user: user.toJSON() });
}));

router.post('/logout', (_req, res) => {
  res.clearCookie(config.cookieName, { ...cookieOptions(), maxAge: undefined });
  res.status(204).end();
});

router.get('/me', requireAuth, (req, res) => res.json({ ok: true, user: req.user.toJSON() }));

export default router;
