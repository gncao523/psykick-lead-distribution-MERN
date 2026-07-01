import { NextFunction, Request, Response } from 'express';

/**
 * Minimal set of hardening headers (avoids pulling in an extra dependency).
 * The API only returns JSON, so a strict, script-free posture is safe.
 */
export function securityHeaders(_req: Request, res: Response, next: NextFunction) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-DNS-Prefetch-Control', 'off');
  res.removeHeader('X-Powered-By');
  next();
}
