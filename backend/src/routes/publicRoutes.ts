import { Router } from 'express';
import { getPublicForm } from '../controllers/formController';
import { submitPublicLead } from '../controllers/leadController';
import { asyncHandler } from '../utils/asyncHandler';

// PUBLIC routes — no authentication. Used by the public form page.
const router = Router();

router.get('/form/:slug', asyncHandler(getPublicForm));
router.post('/:slug', asyncHandler(submitPublicLead));

export default router;
