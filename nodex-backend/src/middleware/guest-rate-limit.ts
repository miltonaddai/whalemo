import { Response, NextFunction } from 'express'
import { AuthRequest } from './auth'

/**
 * Per-IP limit for visitors who are not signed in. The data pages are open to everyone, but some
 * endpoints (the scanner) spend paid provider credits on every uncached request, so anonymous use
 * is capped. Signed-in users are not limited here. Run after optionalAuth so req.user is set.
 *
 * In-process and fixed-window: one API instance runs on Railway, and a restart only resets counts.
 */
export function guestRateLimit({ name, max, windowMs }: { name: string; max: number; windowMs: number }) {
  const hits = new Map<string, { count: number; resetAt: number }>()

  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (req.user) return next()

    const now = Date.now()
    // Drop expired windows now and then so the map stays small.
    if (hits.size > 10_000) {
      for (const [key, entry] of hits) if (entry.resetAt <= now) hits.delete(key)
    }

    const key = req.ip ?? 'unknown'
    const entry = hits.get(key)
    if (!entry || entry.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + windowMs })
      return next()
    }
    if (entry.count < max) {
      entry.count += 1
      return next()
    }

    const retryAfter = Math.ceil((entry.resetAt - now) / 1000)
    res.setHeader('Retry-After', String(retryAfter))
    return res.status(429).json({
      message: `You've reached the ${name} limit for visitors. Sign up free to keep going, or try again in ${Math.ceil(retryAfter / 60)} min.`,
      code: 'GUEST_RATE_LIMITED',
    })
  }
}
