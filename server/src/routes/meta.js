import { Router } from 'express';
import { asyncHandler } from '../errors.js';
import { getMaterialMap } from '../services/materials.js';
import { Slot, DAYS } from '../models/Slot.js';
import { STATUSES } from '../models/PickupRequest.js';

const router = Router();

// Public reference data for the forms.
router.get('/', asyncHandler(async (_req, res) => {
  const [materials, zones] = await Promise.all([getMaterialMap(), Slot.distinct('zone')]);
  res.json({ ok: true, materials, zones: zones.sort(), days: DAYS, statuses: STATUSES });
}));

export default router;
