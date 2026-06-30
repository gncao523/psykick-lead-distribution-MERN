import { Router } from 'express';
import { listLeads, leadStats, assignLead } from '../controllers/leadController';
import { requireAuth } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.use(requireAuth);

router.get('/', asyncHandler(listLeads));
router.get('/stats', asyncHandler(leadStats));
router.post('/:id/assign', asyncHandler(assignLead));

export default router;
