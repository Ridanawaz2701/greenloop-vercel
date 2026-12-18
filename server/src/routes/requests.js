import { Router } from 'express';
import { asyncHandler } from '../errors.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { changeStatus, createRequest, deleteRequest, getRequest, listRequests, updateRequest } from '../services/requests.js';

const router = Router();
router.use(requireAuth);   // every request endpoint needs a login

// Residents see their own requests; coordinators see everyone's.
router.get('/', asyncHandler(async (req, res) => res.json({ ok: true, ...(await listRequests(req.user, req.query)) })));

router.get('/:id', asyncHandler(async (req, res) => res.json({ ok: true, request: await getRequest(req.user, req.params.id) })));

// Only residents book pickups.
router.post('/', requireRole('resident'), asyncHandler(async (req, res) => {
  res.status(201).json({ ok: true, request: await createRequest(req.user, req.body) });
}));

// Only the owner edits, and only while the request is pending.
router.put('/:id', requireRole('resident'), asyncHandler(async (req, res) => {
  res.json({ ok: true, request: await updateRequest(req.user, req.params.id, req.body) });
}));

// Only coordinators move a request through the workflow.
router.patch('/:id/status', requireRole('coordinator'), asyncHandler(async (req, res) => {
  res.json({ ok: true, request: await changeStatus(req.user, req.params.id, req.body) });
}));

// Owner or coordinator.
router.delete('/:id', asyncHandler(async (req, res) => {
  await deleteRequest(req.user, req.params.id);
  res.status(204).end();
}));

export default router;
