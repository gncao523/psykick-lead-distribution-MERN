import { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/AppError';
import { getClientIp } from '../utils/clientIp';

/**
 * Very small fixed-window in-memory rate limiter. Enough to slow brute-force
 * login attempts without adding a dependency or external store. State is
 * per-process, which is fine for a single PM2 instance.
 */
interface Bucket {
  count: number;
  resetAt: number;
}

export function rateLimit(options: { windowMs: number; max: number }) {
  const buckets = new Map<string, Bucket>();

  return (req: Request, _res: Response, next: NextFunction) => {
    const key = getClientIp(req);
    const now = Date.now();
    const bucket = buckets.get(key);

    if (!bucket || now > bucket.resetAt) {
      buckets.set(key, { count: 1, resetAt: now + options.windowMs });
      return next();
    }

    bucket.count += 1;
    if (bucket.count > options.max) {
      throw new AppError(429, 'Too many attempts. Please try again later.');
    }
    next();
  };
}
