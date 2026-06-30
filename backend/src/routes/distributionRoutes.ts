import { Router } from 'express';
import {
  getDistribution,
  createDistribution,
  updateDistribution,
  getDistributionLeads,
} from '../controllers/distributionController';
import { requireAuth } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.use(requireAuth);

router.get('/', asyncHandler(getDistribution));
router.post('/', asyncHandler(createDistribution));
router.put('/', asyncHandler(updateDistribution));
router.get('/leads', asyncHandler(getDistributionLeads));

export default router;
