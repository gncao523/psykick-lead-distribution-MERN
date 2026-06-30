import { Router } from 'express';
import { getForm, createForm } from '../controllers/formController';
import { requireAuth } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.get('/', requireAuth, asyncHandler(getForm));
router.post('/', requireAuth, asyncHandler(createForm));

export default router;
