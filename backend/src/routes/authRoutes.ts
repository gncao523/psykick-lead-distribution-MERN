import { Router } from 'express';
import { login, me } from '../controllers/authController';
import { requireAuth } from '../middleware/auth';
import { rateLimit } from '../middleware/rateLimit';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

// Limit login attempts: 10 per 5 minutes per IP.
const loginLimiter = rateLimit({ windowMs: 5 * 60 * 1000, max: 10 });

router.post('/login', loginLimiter, asyncHandler(login));
router.get('/me', requireAuth, asyncHandler(me));

export default router;
