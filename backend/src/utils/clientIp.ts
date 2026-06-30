import { Request } from 'express';

/**
 * Best-effort extraction of the real visitor IP address.
 *
 * On the VPS the API sits behind a reverse proxy, so the genuine client IP is in
 * the `X-Forwarded-For` header (left-most entry). When `trust proxy` is enabled
 * Express also populates `req.ip` correctly. We normalise IPv6-mapped IPv4
 * addresses (e.g. `::ffff:1.2.3.4`) down to plain IPv4 for readability.
 */
export function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  let ip = '';

  if (typeof forwarded === 'string' && forwarded.length > 0) {
    ip = forwarded.split(',')[0].trim();
  } else if (Array.isArray(forwarded) && forwarded.length > 0) {
    ip = forwarded[0].trim();
  } else {
    ip = req.ip ?? req.socket.remoteAddress ?? '';
  }

  if (ip.startsWith('::ffff:')) {
    ip = ip.slice('::ffff:'.length);
  }
  return ip || 'unknown';
}
