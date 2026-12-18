import { Router } from 'express';
import { asyncHandler } from '../errors.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { myStats, publicStats, summaryStats } from '../services/stats.js';

const router = Router();
router.get('/public', asyncHandler(async (_req, res) => res.json({ ok: true, stats: await publicStats() })));
router.get('/me', requireAuth, asyncHandler(async (req, res) => res.json({ ok: true, stats: await myStats(req.user._id) })));
router.get('/summary', requireRole('coordinator'), asyncHandler(async (_req, res) => res.json({ ok: true, stats: await summaryStats() })));
export default router;
