import { Router } from 'express';
import { asyncHandler, badRequest } from '../errors.js';
import { requireRole } from '../middleware/auth.js';
import { slotQuerySchema } from '../validators/schemas.js';
import { createSlot, deleteSlot, getSlot, listSlots, updateSlot } from '../services/slots.js';

const router = Router();

router.get('/', asyncHandler(async (req, res) => {
  const q = slotQuerySchema.safeParse(req.query);
  if (!q.success) throw badRequest('One of the filters is not valid.');
  res.json({ ok: true, ...(await listSlots(q.data)) });
}));

router.get('/:id', asyncHandler(async (req, res) => {
  res.json({ ok: true, slot: (await getSlot(req.params.id)).toJSON() });
}));

router.post('/', requireRole('coordinator'), asyncHandler(async (req, res) => {
  res.status(201).json({ ok: true, slot: await createSlot(req.body) });
}));

router.put('/:id', requireRole('coordinator'), asyncHandler(async (req, res) => {
  res.json({ ok: true, slot: await updateSlot(req.params.id, req.body) });
}));

router.delete('/:id', requireRole('coordinator'), asyncHandler(async (req, res) => {
  await deleteSlot(req.params.id);
  res.status(204).end();
}));

export default router;
