import { Router } from 'express';
import authRoutes from './authRoutes';
import clientRoutes from './clientRoutes';
import formRoutes from './formRoutes';
import distributionRoutes from './distributionRoutes';
import leadRoutes from './leadRoutes';
import publicRoutes from './publicRoutes';

const router = Router();

router.get('/health', (_req, res) => res.json({ status: 'ok' }));

router.use('/auth', authRoutes);
router.use('/clients', clientRoutes);
router.use('/form', formRoutes);
router.use('/distribution', distributionRoutes);
router.use('/leads', leadRoutes);

// Public, unauthenticated form endpoints.
router.use('/public', publicRoutes);

export default router;
