// Basic abuse protection for a small public server: per-IP rate limits, security headers,
// and a same-origin check for WebSocket connections. In-memory, so it's per server instance.
import type { IncomingMessage } from 'http';
import type { NextFunction, Request, Response } from 'express';

/** Real client IP behind a proxy (Render/Cloudflare put it in X-Forwarded-For). */
export function clientIp(req: IncomingMessage): string {
  const fwd = req.headers['x-forwarded-for'];
  const first = (Array.isArray(fwd) ? fwd[0] : fwd)?.split(',')[0]?.trim();
  return first || req.socket.remoteAddress || 'unknown';
}

// Fixed-window counters: key → { count, resetAt }
const buckets = new Map<string, { count: number; resetAt: number }>();

/** Returns true if this hit is allowed; false once `limit` hits happened within `windowMs`. */
export function hit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || now >= b.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  b.count += 1;
  return b.count <= limit;
}

// Forget expired counters now and then so memory stays flat.
setInterval(() => {
  const now = Date.now();
  for (const [k, b] of buckets) if (now >= b.resetAt) buckets.delete(k);
}, 60_000).unref();

/** Express middleware: `limit` requests per `windowMs` per IP for this route group. */
export function rateLimit(name: string, limit: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (hit(`${name}:${clientIp(req)}`, limit, windowMs)) return next();
    res.setHeader('Retry-After', Math.ceil(windowMs / 1000));
    res.status(429).json({ error: 'Çok fazla istek. Biraz sonra tekrar dene.' });
  };
}

/** Conservative security headers that don't break maps, Firebase sign-in or Wikimedia photos. */
export function securityHeaders(_req: Request, res: Response, next: NextFunction) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY'); // no embedding QLove in other sites (clickjacking)
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(self), camera=(), microphone=(), payment=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups'); // Google sign-in popup
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=15552000; includeSubDomains');
  }
  next();
}

/**
 * Only accept WebSocket connections opened by our own pages. Stops another website from
 * silently connecting to QLove through a visitor's browser (cross-site WebSocket hijacking).
 */
export function isAllowedWsOrigin(req: IncomingMessage): boolean {
  const origin = req.headers.origin;
  if (!origin) return process.env.NODE_ENV !== 'production'; // scripts/tests in dev only
  try {
    const originHost = new URL(origin).host;
    const host = (req.headers['x-forwarded-host'] as string | undefined) ?? req.headers.host;
    return originHost === host;
  } catch {
    return false;
  }
}
