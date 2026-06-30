import { Router } from 'express';
import {
  listClients,
  getClient,
  getClientLeads,
  createClient,
  updateClient,
  deleteClient,
} from '../controllers/clientController';
import { requireAuth } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.use(requireAuth); // entire clients API is admin-only

router.get('/', asyncHandler(listClients));
router.post('/', asyncHandler(createClient));
router.get('/:id', asyncHandler(getClient));
router.get('/:id/leads', asyncHandler(getClientLeads));
router.put('/:id', asyncHandler(updateClient));
router.delete('/:id', asyncHandler(deleteClient));

export default router;
